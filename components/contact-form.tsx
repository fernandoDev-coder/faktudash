"use client";

import { useRef, useState, type FormEvent } from "react";
import { buttonClass } from "./button-styles";
import { parseContact, reasons, type Reason } from "@/lib/contact";
import { track } from "@/lib/measurement";

export function ContactForm({ es, reason, plan }: { es: boolean; reason: Reason; plan: string }) {
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  const sending = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const form = event.currentTarget;
    const data = parseContact({ ...Object.fromEntries(new FormData(form)), plan });
    if (!data) {
      setStatus(es ? "Revisa el nombre, la dirección de correo y los 20 caracteres mínimos del mensaje sin espacios exteriores." :
        "Check your name, email and message. Use at least 20 characters excluding surrounding spaces.");
      return;
    }

    sending.current = true;
    setPending(true);
    setStatus(es ? "Enviando…" : "Sending…");
    try {
      const response = await fetch("/api/contact", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, website: "" }), signal: AbortSignal.timeout(20000),
      });
      if (response.status === 429) {
        const minutes = Math.ceil(Number(response.headers.get("Retry-After") || 300) / 60);
        setStatus(es ? `Espera ${minutes} min antes de enviar otro mensaje.` : `Wait ${minutes} min before sending again.`);
        return;
      }
      if (!response.ok || (await response.json()).accepted !== true) throw new Error();
      form.reset();
      setStatus(es ? "El proveedor de correo ha aceptado tu mensaje para envío." : "The email provider accepted your message for delivery.");
      track("contact_submit_success");
      if (data.reason === "access") track("beta_access_request");
    } catch {
      setStatus(es ? "No hemos podido confirmar el envío. Espera cinco minutos y vuelve a intentarlo." :
        "We could not confirm submission. Please wait five minutes and try again.");
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return <form method="post" onSubmit={submit} onInput={() => setStatus("")} className="space-y-4">
    <fieldset disabled={pending} className="min-w-0 space-y-4">
      <legend className="sr-only">{es ? "Datos de contacto" : "Contact details"}</legend>
      <label hidden>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label><span className="field-label">{es ? "Nombre" : "Name"}</span>
          <input name="name" autoComplete="name" required maxLength={80} className="field-control" /></label>
        <label><span className="field-label">{es ? "Correo electrónico" : "Email"}</span>
          <input name="email" type="email" autoComplete="email" required maxLength={160} className="field-control" /></label>
      </div>
      <label className="block"><span className="field-label">{es ? "Motivo de contacto" : "Reason for contacting us"}</span>
        <select name="reason" className="field-control" defaultValue={reason} required>
          {Object.entries(reasons).map(([key, labels]) => <option key={key} value={key}>
            {labels[es ? 0 : 1]}{key === "access" && plan ? " · " + (plan === "starter" ? es ? "Gratis" : "Free" : plan === "pro" ? "Pro" : "Premium") : ""}
          </option>)}
        </select>
      </label>
      <label className="block"><span className="field-label">{es ? "Mensaje" : "Message"} · {es ? "20 a 2000 caracteres" : "20 to 2,000 characters"}</span>
        <textarea name="message" required minLength={20} maxLength={2000} rows={5} className="field-control resize-y" /></label>
      <button className={buttonClass()} type="submit">{es ? "Enviar mensaje" : "Send message"}</button>
    </fieldset>
    <p role="status" aria-live="polite" className="text-sm">{status}</p>
  </form>;
}
