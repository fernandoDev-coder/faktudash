import "server-only";

// Only publish explicitly verified role inboxes. Never fall back to the delivery address.
const verified = new Set(process.env.VERIFIED_CONTACT_CHANNELS?.split(",").map(key => key.trim()));
export const contactEmails = {
  legal: verified.has("legal") ? "legal@faktudash.com" : "",
  contact: verified.has("contact") ? "contacto@faktudash.com" : "",
  support: verified.has("support") ? "soporte@faktudash.com" : "",
  privacy: verified.has("privacy") ? "privacidad@faktudash.com" : "",
};

export function betaAccessHrefForPlan(plan?: "starter" | "pro" | "premium") {
  const query = new URLSearchParams({ reason: "access" });
  if (plan) query.set("plan", plan);
  return "/contact?" + query.toString();
}

export const betaAccessHref = betaAccessHrefForPlan();

export function isBetaMode() {
  return process.env.BETA_MODE !== "false";
}

export function arePaymentsEnabled() {
  return process.env.PAYMENTS_ENABLED === "true";
}

export function isStripeLiveEnabled() {
  return process.env.STRIPE_LIVE_ENABLED === "true";
}

export function getPaymentUnavailableMessage() {
  return "Los pagos todavia no estan disponibles durante la beta privada.";
}
