"use client";

import { useEffect, useRef, useState } from "react";
import { readDraft, type DraftEntry } from "@/lib/form-draft";

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
function controls(form: HTMLFormElement): Control[] {
  return Array.from(form.elements).filter((element): element is Control =>
    (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement)
    && Boolean(element.name) && !element.disabled && !element.hasAttribute("data-no-autosave")
    && element.autocomplete !== "one-time-code"
    && !(element instanceof HTMLInputElement && ["password", "file", "hidden", "submit"].includes(element.type)));
}

export function AutosaveForm({ children, storageKey, savedLabel = "Borrador guardado",
  restoredLabel = "Borrador recuperado", className = "", action, onSubmit, onInput, autoComplete, onRestore,
}: {
  children: React.ReactNode;
  storageKey: string;
  savedLabel?: string;
  restoredLabel?: string;
  className?: string;
  action?: (formData: FormData) => Promise<void>;
  onInput?: React.FormEventHandler<HTMLFormElement>;
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
  autoComplete?: React.HTMLInputAutoCompleteAttribute;
  onRestore?: (entries: DraftEntry[]) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const timerRef = useRef<number | null>(null);
  const frameRef = useRef<number | null>(null);
  const blockedRef = useRef(false);
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState("");
  const [draft, setDraft] = useState<DraftEntry[] | null>(null);
  const [english, setEnglish] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const en = document.documentElement.lang === "en";
      setEnglish(en);
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return;
        const entries = readDraft(raw);
        if (!entries?.length) {
          blockedRef.current = true;
          setStatus(en ? "The saved draft could not be read. Discard it to save another draft."
            : "No se pudo leer el borrador guardado. Descártalo para guardar otro.");
          return;
        }
        // Never overwrite current server data with a stale draft without a user choice.
        setDraft(entries);
        setStatus(en ? "A saved draft is available." : "Hay un borrador guardado.");
      } catch {
        setStatus(en ? "Draft storage is unavailable. Keep this tab open."
          : "El almacenamiento de borradores no está disponible. Conserva esta pestaña abierta.");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storageKey]);

  useEffect(() => () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
  }, []);

  function restoreDraft() {
    if (!draft || !formRef.current) return;
    onRestore?.(draft);
    frameRef.current = window.requestAnimationFrame(() => {
      if (!formRef.current) return;
      const fields = controls(formRef.current);
      for (const [name, value, position] of draft) {
        const field = fields.filter((control) => control.name === name)[position];
        if (!field || field.hasAttribute("data-draft-controlled")) continue;
        if (field instanceof HTMLInputElement && ["checkbox", "radio"].includes(field.type)) field.checked = value === "true";
        else {
          const prototype = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype
            : field instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
          Object.getOwnPropertyDescriptor(prototype, "value")?.set?.call(field, value);
        }
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.dispatchEvent(new Event("change", { bubbles: true }));
      }
      setDraft(null);
      setStatus(restoredLabel);
    });
  }

  function saveDraft() {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (!enabled || blockedRef.current || draft) return;
    timerRef.current = window.setTimeout(writeDraft, 450);
  }

  function writeDraft() {
      if (!enabled || !formRef.current) return;
      const counts = new Map<string, number>();
      const entries: DraftEntry[] = controls(formRef.current).map((field) => {
        const position = counts.get(field.name) ?? 0;
        counts.set(field.name, position + 1);
        const value = field instanceof HTMLInputElement && ["checkbox", "radio"].includes(field.type)
          ? String(field.checked) : field.value;
        return [field.name, value, position];
      });
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(entries));
        setStatus(savedLabel);
      } catch {
        setStatus(english ? "This browser could not save the draft. Keep this tab open."
          : "No se pudo guardar el borrador en este navegador. Conserva esta pestaña abierta.");
      }
  }

  return (
    <form ref={formRef} action={action} onSubmit={(event) => {
      // Keep the recovery copy through server validation failures and mail-client handoffs.
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (!blockedRef.current && !draft) writeDraft();
      onSubmit?.(event);
    }} onInput={(event) => {
      onInput?.(event);
      if (event.target instanceof Element && event.target.hasAttribute("name")) saveDraft();
    }} onChange={(event) => {
      if (event.target instanceof Element && event.target.hasAttribute("name")) saveDraft();
    }} autoComplete={autoComplete} className={className}>
      <label className="flex min-h-11 items-center gap-3 text-sm text-zinc-600">
        <input type="checkbox" className="size-4 shrink-0 accent-app-accent" checked={enabled}
          onChange={(event) => {
            if (timerRef.current) window.clearTimeout(timerRef.current);
            setEnabled(event.target.checked);
          }} />
        {english ? "Autosave a copy on this device" : "Guardar una copia automática en este dispositivo"}
      </label>
      <div className={status || draft ? "flex flex-wrap items-center gap-3" : "hidden"}>
        <p className="autosave-status" aria-live="polite">{status}</p>
        {draft ? <button type="button" className="min-h-11 text-xs font-medium underline" onClick={restoreDraft}>
          {english ? "Restore draft" : "Recuperar borrador"}
        </button> : null}
        {status ? <button type="button" className="min-h-11 text-xs underline" onClick={() => {
          try {
            if (timerRef.current) window.clearTimeout(timerRef.current);
            window.localStorage.removeItem(storageKey);
            blockedRef.current = false;
            setEnabled(false);
            setDraft(null);
            setStatus("");
          } catch { /* Leave the recovery copy and all current input intact. */ }
        }}>{english ? "Discard saved draft" : "Descartar borrador guardado"}</button> : null}
      </div>
      {children}
    </form>
  );
}
