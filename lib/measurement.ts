type EventName = "contact_submit_success" | "beta_access_request" | "signup_started" | "signup_completed";
type Tag = (...values: unknown[]) => void;
type TagWindow = Window & { dataLayer?: IArguments[]; gtag?: Tag };

export const consentKey = "faktudash-consent-v1";
export const consentDuration = 180 * 86400000;
export const canonical = "https://www.faktudash.com";
const routes = new Set(["/", "/pricing", "/support", "/contact", "/register"]);
let active: { path: string; tag: Tag; view: TagWindow; id: string } | undefined;

export function preference() {
  try {
    const { analytics, expires } = JSON.parse(localStorage.getItem(consentKey) || "null");
    if (typeof analytics === "boolean" && Number.isSafeInteger(expires) && expires > Date.now() &&
        expires <= Date.now() + consentDuration) return { analytics, expires };
  } catch { /* Missing, invalid or blocked storage keeps measurement off. */ }
  return null;
}

function emit(name: EventName | "page_view" | "pricing_view" | "plan_selected" | "cta_click", fields = {}) {
  if (active && location.pathname === active.path && preference()?.analytics) {
    active.tag("event", name, fields);
  }
}

export function track(name: EventName) {
  if (active?.path === (name.startsWith("signup_") ? "/register" : "/contact")) emit(name);
}

export function stopMeasurement() {
  if (!active) return;
  const { view, id } = active;
  active = undefined;
  Reflect.set(view, "ga-disable-" + id, true);
  view.frameElement?.remove();
}

export function clearAnalyticsCookies() {
  for (const pair of document.cookie.split(";")) {
    const name = pair.split("=")[0].trim();
    if (/^_ga(?:_[A-Z0-9]+)?$/.test(name)) {
      for (const domain of ["", "; Domain=faktudash.com", "; Domain=www.faktudash.com"]) {
        document.cookie = name + "=; Max-Age=0; Path=/" + domain;
      }
    }
  }
}

// A disposable blank document keeps the tag away from page markup, forms, URL parameters
// and router history. Destroy its context on route change, page hide or withdrawal.
export function startMeasurement(path: string, id: string) {
  if (location.origin !== canonical || !routes.has(path) || path !== location.pathname || !preference()?.analytics) return;
  const frame = document.createElement("iframe");
  frame.hidden = true;
  frame.title = "Analytics";
  frame.referrerPolicy = "no-referrer";
  frame.srcdoc = '<meta name="referrer" content="no-referrer">';
  frame.onload = () => {
    const view = frame.contentWindow as TagWindow | null;
    if (!view || !frame.isConnected || path !== location.pathname || !preference()?.analytics || active) return;
    view.dataLayer = [];
    // The Google tag consumes Arguments objects, not arrays.
    // eslint-disable-next-line prefer-rest-params
    view.gtag = function () { view.dataLayer?.push(arguments); };
    const tag = view.gtag;
    active = { path, tag, view, id };
    tag("consent", "default", {
      analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
    });
    tag("consent", "update", { analytics_storage: "granted" });
    tag("js", new Date());
    tag("config", id, {
      send_page_view: false, page_location: canonical + path, page_title: "FaktuDash", page_referrer: "",
      allow_google_signals: false, allow_ad_personalization_signals: false, allow_enhanced_conversions: false,
      cookie_domain: "www.faktudash.com", cookie_expires: consentDuration / 1000, cookie_update: false,
      cookie_flags: "SameSite=Lax;Secure",
    });
    if (path !== "/register") emit("page_view");
    if (path === "/pricing") emit("pricing_view");
    const script = view.document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    view.document.head.append(script);
  };
  document.body.append(frame);

  function click(event: MouseEvent) {
    if (!event.isTrusted || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLElement>("a[data-plan], a[data-cta]");
    const { plan, cta } = link?.dataset ?? {};
    if (plan && ["starter", "pro", "premium"].includes(plan)) emit("plan_selected", { plan });
    if (cta && ["login", "access", "plans"].includes(cta)) emit("cta_click", { cta });
  }
  const observer = path === "/" ? new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting) && active) {
      emit("pricing_view");
      observer?.disconnect();
    }
  }) : null;
  const plans = document.getElementById("plans");
  if (plans) observer?.observe(plans);
  document.addEventListener("click", click, true);
  return () => {
    observer?.disconnect();
    document.removeEventListener("click", click, true);
    stopMeasurement();
    frame.remove();
  };
}
