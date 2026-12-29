import Stripe from "stripe";

let stripeClient: Stripe | null = null;

export function getStripe() {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (process.env.VERCEL_ENV === "preview" && !secretKey?.startsWith("sk_test_")) {
    throw new Error("Las vistas previas requieren Stripe de prueba.");
  }

  if (!secretKey) {
    throw new Error("Falta STRIPE_SECRET_KEY.");
  }

  if (!stripeClient) {
    stripeClient = new Stripe(secretKey, {
      // Keep this explicit pin aligned with the Stripe SDK and review the webhook contract before enabling payments.
      apiVersion: "2026-12-16.endive",
      typescript: true,
    });
  }

  return stripeClient;
}

export function getStripeProPriceId() {
  const priceId = process.env.STRIPE_PRO_PRICE_ID;

  if (!priceId) {
    throw new Error("Falta STRIPE_PRO_PRICE_ID.");
  }

  return priceId;
}

export function getStripePremiumPriceId() {
  const priceId = process.env.STRIPE_PREMIUM_PRICE_ID;

  if (!priceId) {
    throw new Error("Falta STRIPE_PREMIUM_PRICE_ID.");
  }

  return priceId;
}

export function getStripePriceId(plan: "pro" | "premium") {
  return plan === "premium" ? getStripePremiumPriceId() : getStripeProPriceId();
}

export function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
