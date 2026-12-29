"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { buttonClass } from "./button-styles";
import { canonical, clearAnalyticsCookies, consentDuration, consentKey, preference, startMeasurement, stopMeasurement } from "@/lib/measurement";

const openSettings = "faktudash:preferences";

export function CookieSettings({ es }: { es: boolean }) {
  return <button type="button" className="py-2 underline underline-offset-4" aria-haspopup="dialog"
    onClick={() => window.dispatchEvent(new Event(openSettings))}>
    {es ? "Configurar cookies" : "Cookie settings"}
  </button>;
}

export function Consent({ es, id }: { es: boolean; id: string | null }) {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [available, setAvailable] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const enabled = !!id && location.origin === canonical;
    const element = dialog.current!;
    let cleanup: (() => void) | undefined;
    let timer: number;
    function open() {
      setAvailable(enabled);
      setAnalytics(enabled && !!preference()?.analytics);
      setExpanded(true);
      if (!element.open) element.showModal();
    }
    function sync() {
      cleanup?.();
      clearTimeout(timer);
      const saved = preference();
      if (enabled && id && saved?.analytics) {
        cleanup = startMeasurement(path, id);
      } else {
        clearAnalyticsCookies();
      }
      if (saved) {
        // Browsers cap setTimeout at about 24 days.
        const check = () => {
          const left = saved.expires - Date.now();
          if (left <= 0) sync();
          else timer = window.setTimeout(check, Math.min(left, 86400000));
        };
        check();
      } else if (enabled && ["/", "/pricing", "/support", "/contact"].includes(path)) {
        open();
        setExpanded(false);
      }
    }
    function storage(event: StorageEvent) {
      if (!event.key || event.key === consentKey) {
        element.close();
        sync();
      }
    }
    function resume(event: PageTransitionEvent) { if (event.persisted) sync(); }
    window.addEventListener(openSettings, open);
    window.addEventListener("storage", storage);
    window.addEventListener("pagehide", stopMeasurement);
    window.addEventListener("pageshow", resume);
    window.addEventListener("faktudash:sync", sync);
    sync();
    return () => {
      clearTimeout(timer);
      cleanup?.();
      window.removeEventListener(openSettings, open);
      window.removeEventListener("storage", storage);
      window.removeEventListener("pagehide", stopMeasurement);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("faktudash:sync", sync);
    };
  }, [path, id]);

  function choose(allow: boolean) {
    const previous = preference()?.analytics;
    if (!allow) {
      stopMeasurement();
      clearAnalyticsCookies();
    }
    try {
      localStorage.setItem(consentKey, JSON.stringify({ analytics: allow, expires: Date.now() + consentDuration }));
      setNotice("");
    } catch {
      setNotice(es ? "No se pudo guardar la preferencia. Revisa el almacenamiento del navegador." : "Could not save your choice. Check browser storage.");
      return;
    }
    dialog.current?.close();
    if (previous !== allow) window.dispatchEvent(new Event("faktudash:sync"));
  }

  return <>
    <dialog ref={dialog} className="consent" aria-labelledby="cookie-title" aria-describedby="cookie-info">
      <h2 className="text-xl font-semibold" id="cookie-title">{es ? "Tu privacidad" : "Your privacy"}</h2>
      <p className="my-4 text-sm leading-6" id="cookie-info">
        {es ? "Usamos almacenamiento necesario para la sesión y tus preferencias. " : "We use necessary storage for sessions and preferences. "}
        {available ? (es ? "Con tu permiso, Google Analytics medirá visitas y acciones en las páginas públicas. Puedes retirar tu permiso desde el pie de página. " :
          "With your permission, Google Analytics measures public page visits and actions. Withdraw permission in the footer. ") :
          (es ? "La analítica está desactivada en este entorno. " : "Analytics is disabled in this environment. ")}
        <a href="/legal/cookies" className="underline">{es ? "Política de cookies" : "Cookie policy"}</a>
      </p>
      {expanded && <div className="mb-4 space-y-3">
        <label className="block"><input type="checkbox" checked disabled /> {es ? "Necesarias" : "Necessary"}</label>
        <label className="block"><input type="checkbox" disabled={!available} checked={analytics}
          onChange={event => setAnalytics(event.target.checked)} /> {es ? "Analíticas de Google" : "Google Analytics"}</label>
      </div>}
      {available && <div className="grid gap-3 sm:grid-cols-2">
        <button className={buttonClass()} onClick={() => choose(true)}>{es ? "Aceptar todas" : "Accept all"}</button>
        <button className={buttonClass()} onClick={() => choose(false)}>{es ? "Rechazar todas" : "Reject all"}</button>
      </div>}
      <div className="mt-3 flex flex-wrap justify-between gap-3 text-sm">
        {available && <button className="text-link" onClick={() => expanded ? choose(analytics) : setExpanded(true)}>
          {expanded ? (es ? "Guardar preferencias" : "Save preferences") : (es ? "Configurar preferencias" : "Manage preferences")}
        </button>}
        <button className="underline" onClick={() => dialog.current?.close()}>{es ? "Cerrar" : "Close"}</button>
      </div>
      <p role="status">{notice}</p>
    </dialog>
  </>;
}
