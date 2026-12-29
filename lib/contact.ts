export const reasons = {
  access: ["Solicitar acceso", "Request access"],
  general: ["Consulta general", "General enquiry"],
  support: ["Soporte técnico", "Technical support"],
  privacy: ["Privacidad y protección de datos", "Privacy and data protection"],
  feedback: ["Sugerencia o mejora", "Suggestion or improvement"],
} as const;

export type Reason = keyof typeof reasons;
export function isReason(value: unknown): value is Reason {
  return typeof value === "string" && Object.hasOwn(reasons, value);
}

export function validAddress(value: string) {
  return value.length <= 160 && /^[a-z0-9_+%-]+(?:\.[a-z0-9_+%-]+)*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i.test(value);
}

export function parseContact(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const { name, email, reason, message, website, plan } = input as Record<string, unknown>;
  if (website !== "" || !isReason(reason) || typeof name !== "string" || typeof message !== "string" ||
      typeof email !== "string" || !validAddress(email) || !name.trim() || name.length > 80 ||
      /[\r\n\u2028\u2029]/.test(name) || message.trim().length < 20 || message.length > 2000) return null;
  return {
    name: name.trim(), email, reason, message: message.trim(),
    plan: reason === "access" && (plan === "starter" || plan === "pro" || plan === "premium") ? plan : "",
  };
}
