"use client";

import { useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { registerAction } from "@/app/actions/auth";
import { track } from "@/lib/measurement";
import { translateMessage } from "@/lib/message-translations";

export function RegisterForm({ children, emailLabel, locale }: { children: ReactNode; emailLabel: string; locale: string }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const started = useRef(false);
  const router = useRouter();

  async function submit(data: FormData) {
    if (!started.current) {
      started.current = true;
      track("signup_started");
    }
    const result = await registerAction(data);
    if (result.completed) {
      track("signup_completed");
      router.replace("/welcome");
    } else {
      setError(translateMessage(result.error, locale));
    }
  }

  return <form action={submit} autoComplete="on" className="mt-6 space-y-4">
    <p role="status">{error}</p>
    <label className="block">
      <span className="field-label">{emailLabel}</span>
      <input name="email" type="email" autoComplete="email" required value={email}
        onChange={event => setEmail(event.target.value)} className="field-control" />
    </label>
    {children}
  </form>;
}
