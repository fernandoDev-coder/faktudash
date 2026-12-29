type EventName = "contact_submit_success" | "beta_access_request" | "signup_started" | "signup_completed";
type Tag = (...values: unknown[]) => void;
type TagWindow = Window & { dataLayer?: IArguments[]; gtag?: Tag };

export const consentKey = "faktudash-consent-v2";
export const consentDuration = 180 * 86400000;
export const canonical = "https://www.faktudash.com";
const routes = new Set(["/", "/pricing", "/support", "/contact"]);
export function isPublicMeasurementPath(path: string) { return routes.has(path); }

export function recordDecision(analytics: boolean) {
  const decidedAt = Date.now();
  return { version: 2, analytics, decidedAt, expires: decidedAt + consentDuration };
}
type Session = {
  path: string;
  id: string;
  frame: HTMLIFrameElement;
  tag?: Tag;
  observer?: IntersectionObserver;
};
let active: Session | undefined;

export function preference() {
  try {
    const { version, analytics, decidedAt, expires } = JSON.parse(localStorage.getItem(consentKey) || "null");
    const now = Date.now();
    if (version === 2 && typeof analytics === "boolean" && Number.isSafeInteger(decidedAt) &&
        decidedAt <= now && expires === decidedAt + consentDuration && expires > now) return { analytics, expires };
  } catch { /* Missing, invalid or blocked storage keeps measurement off. */ }
  return null;
}

function allowed(path: string) {
  return location.origin === canonical && isPublicMeasurementPath(path) && location.pathname === path && preference()?.analytics === true;
}

function emit(name: EventName | "page_view" | "pricing_view" | "plan_selected" | "cta_click", fields = {}) {
  if (!active?.tag || !allowed(active.path)) return;
  active.tag("event", name, {
    ...fields, send_to: active.id, page_location: canonical + active.path, page_title: "FaktuDash", page_referrer: "",
  });
}

export function track(name: EventName) {
  // Auth, registration and account flows are outside the public measurement boundary.
  if (active?.path === "/contact" && (name === "contact_submit_success" || name === "beta_access_request")) emit(name);
}

export function stopMeasurement() {
  if (!active) return;
  const { frame, id, observer } = active;
  active = undefined;
  observer?.disconnect();
  document.removeEventListener("click", click, true);
  frame.onload = null;
  if (frame.contentWindow) Reflect.set(frame.contentWindow, "ga-disable-" + id, true);
  frame.remove();
}

export function clearAnalyticsCookies() {
  try {
    for (const pair of document.cookie.split(";")) {
      const name = pair.split("=")[0].trim();
      if (/^_ga(?:_[A-Z0-9]+)?$/.test(name)) {
        for (const domain of ["", "; Domain=faktudash.com", "; Domain=www.faktudash.com"]) {
          document.cookie = name + "=; Max-Age=0; Path=/" + domain;
        }
      }
    }
  } catch { /* The browser may deny access to cookies. The tag is already stopped. */ }
}

function click(event: MouseEvent) {
  if (!event.isTrusted || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLElement>("a[data-plan], a[data-cta]");
  const { plan, cta } = link?.dataset ?? {};
  if (plan && ["starter", "pro", "premium"].includes(plan)) emit("plan_selected", { plan });
  if (cta && ["login", "access", "plans"].includes(cta)) emit("cta_click", { cta });
}

function visit(session: Session) {
  if (active !== session || !session.tag || !allowed(session.path)) return;
  session.observer?.disconnect();
  emit("page_view");
  if (session.path === "/pricing") emit("pricing_view");
  const plans = session.path === "/" && document.getElementById("plans");
  if (plans) {
    const observer = new IntersectionObserver(entries => {
      if (session.observer === observer && session.path === "/" && entries.some(entry => entry.isIntersecting)) {
        emit("pricing_view");
        observer.disconnect();
      }
    });
    session.observer = observer;
    observer.observe(plans);
  }
}

// Keep one tag across public client-side navigation. Never pass the parent DOM, full URL
// or history to automatic pageview collection. Tear down the frame on exit or withdrawal.
export function startMeasurement(path: string, id: string) {
  if (!allowed(path) || !/^G-[A-Z0-9]{10}$/.test(id)) return stopMeasurement();
  if (active?.id === id && active.frame.isConnected) {
    if (active.path !== path) {
      active.path = path;
      visit(active);
    }
    return;
  }
  stopMeasurement();
  if (document.querySelector('script[src*="googletagmanager.com/"],script[src*="google-analytics.com/"]') ||
      typeof (window as TagWindow).gtag === "function") return;

  const frame = document.createElement("iframe");
  const session: Session = { path, id, frame };
  active = session;
  frame.hidden = true;
  frame.title = "Analytics";
  frame.referrerPolicy = "no-referrer";
  frame.srcdoc = '<meta name="referrer" content="no-referrer">';
  frame.onload = () => {
    const view = frame.contentWindow as TagWindow | null;
    if (!view || active !== session || !frame.isConnected || session.tag) return;
    if (!allowed(session.path)) return stopMeasurement();
    view.dataLayer = [];
    // The Google tag consumes Arguments objects.
    // eslint-disable-next-line prefer-rest-params
    view.gtag = function () { view.dataLayer?.push(arguments); };
    const tag = view.gtag;
    session.tag = tag;
    tag("consent", "default", {
      analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
    });
    tag("consent", "update", { analytics_storage: "granted" });
    tag("js", new Date());
    tag("config", id, {
      send_page_view: false, page_location: canonical + session.path, page_title: "FaktuDash", page_referrer: "",
      allow_google_signals: false, allow_ad_personalization_signals: false, allow_enhanced_conversions: false,
      allow_linker: false, ads_data_redaction: true, url_passthrough: false,
      cookie_domain: "www.faktudash.com", cookie_expires: consentDuration / 1000, cookie_update: false,
      cookie_flags: "SameSite=Lax;Secure",
    });
    visit(session);
    document.addEventListener("click", click, true);
    const script = view.document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    view.document.head.append(script);
  };
  document.body.append(frame);
}
