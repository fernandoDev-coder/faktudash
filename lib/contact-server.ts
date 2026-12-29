import "server-only";
import { createHmac } from "node:crypto";
import { validAddress, reasons, type parseContact } from "@/lib/contact";
import { hasAdminConfiguration } from "@/lib/supabase/server";
import { checkRateLimit, rateLimitResponse, requestActor } from "@/lib/rate-limit";

export function mailSettings() {
  const { CONTACT_ENABLED, CONTACT_TO_EMAIL: to, CONTACT_FROM_EMAIL: from, EMAIL_API_KEY: key } = process.env;
  if (CONTACT_ENABLED !== "true" || !hasAdminConfiguration() || !to || !from || !key?.trim() ||
      !validAddress(to) || !validAddress(from)) return null;
  return { to, from, key };
}

export async function sendContact(data: NonNullable<ReturnType<typeof parseContact>>, config: NonNullable<ReturnType<typeof mailSettings>>) {
  const hash = (value: string) => createHmac("sha256", config.key).update(value).digest("hex");
  const fingerprint = hash(JSON.stringify(data));
  const checks = [
    ["contact", hash(await requestActor())],
    ["contact", hash(data.email.toLowerCase())],
    ["contactDuplicate", fingerprint],
    ["contactDaily", "resend"],
  ] as const;
  for (const [policy, actor] of checks) {
    const limit = await checkRateLimit(policy, actor);
    if (!limit.allowed) return rateLimitResponse(limit);
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + config.key,
      "Idempotency-Key": "contact/" + fingerprint,
    },
    body: JSON.stringify({
      from: config.from, to: [config.to], reply_to: data.email,
      subject: "FaktuDash · " + reasons[data.reason][0] + (data.plan ? " · " + data.plan : ""),
      text: data.name + "\n\n" + data.message,
    }),
    signal: AbortSignal.timeout(8000), redirect: "error", cache: "no-store",
  });
  const result = response.ok ? await response.json() : null;
  if (typeof result?.id !== "string" || !result.id.trim()) throw new Error("Unconfirmed delivery");
  return Response.json({ accepted: true }, { headers: { "Cache-Control": "no-store" } });
}
