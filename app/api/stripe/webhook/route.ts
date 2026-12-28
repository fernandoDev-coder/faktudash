import { canUseAuthEnvironment } from "@/lib/supabase/environment";
import { arePaymentsEnabled, isBetaMode, isStripeLiveEnabled } from "@/lib/beta-config";
import { NextResponse } from "next/server";
import { checkRateLimit, rateLimitResponse } from "@/lib/rate-limit";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";
import { syncSubscription } from "@/lib/stripe-subscription";

export async function POST(request: Request) {
  // Do not process billing events during the non-charging beta. A non-2xx
  // response allows legitimate events to be retried rather than acknowledged.
  if (isBetaMode() || !arePaymentsEnabled()) {
    return NextResponse.json({ error: "Facturación no disponible." }, { status: 503 });
  }
  if (!canUseAuthEnvironment()) return NextResponse.json({ error: "Servicio no disponible." }, { status: 503 });
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook no configurado." }, { status: 400 });
  }

  if (!process.env.STRIPE_SECRET_KEY ||
    (!isStripeLiveEnabled() && process.env.STRIPE_SECRET_KEY.startsWith("sk_live_")) ||
    (process.env.VERCEL_ENV === "preview" && !process.env.STRIPE_SECRET_KEY.startsWith("sk_test_"))) {
    return NextResponse.json({ error: "Servicio no disponible." }, { status: 503 });
  }
  const stripe = getStripe();
  const body = await request.text();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Firma de Stripe invalida." }, { status: 400 });
  }

  if (event.livemode && (process.env.VERCEL_ENV === "preview" || !isStripeLiveEnabled())) {
    return NextResponse.json({ error: "Evento no permitido." }, { status: 400 });
  }
  const admin = createAdminClient();
  const { error: eventError } = await admin.from("billing_events").insert({
    event_id: event.id,
    type: event.type,
    payload: { created: event.created, livemode: event.livemode },
  });

  if (eventError && eventError.code !== "23505") {
    return NextResponse.json({ error: "No se pudo registrar el evento de facturación." }, { status: 500 });
  }

  const limit = await checkRateLimit("webhook", event.account || "platform");
  if (!limit.allowed) return rateLimitResponse(limit);
  const { data: claim, error: claimError } = await admin.rpc("claim_billing_event", { p_event_id: event.id });
  if (claim?.status === "done") return NextResponse.json({ received: true, duplicate: true });
  if (claimError || claim?.status !== "acquired" || !claim.token) {
    return NextResponse.json({ error: "Reintentar más tarde." }, { status: 503, headers: { "Retry-After": "30" } });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (typeof session.subscription === "string") {
          const subscription = await stripe.subscriptions.retrieve(session.subscription);
          await syncSubscription(admin, subscription, session.client_reference_id ?? session.metadata?.owner_id ?? null);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated": {
        // Delivery order is not guaranteed. Read the current state before granting access.
        const current = await stripe.subscriptions.retrieve(event.data.object.id);
        await syncSubscription(admin, current, null);
        break;
      }
      case "customer.subscription.deleted": {
        await syncSubscription(admin, event.data.object as Stripe.Subscription, null);
        break;
      }
    }
  } catch {
    await admin.rpc("finish_billing_event", { p_event_id: event.id, p_token: claim.token, p_error: "processing_failed" });
    return NextResponse.json({ error: "No se pudo procesar el evento." }, { status: 500 });
  }

  const finished = await admin.rpc("finish_billing_event", { p_event_id: event.id, p_token: claim.token });
  if (finished.error || !finished.data) {
    return NextResponse.json({ error: "No se pudo confirmar el evento." }, { status: 503 });
  }
  return NextResponse.json({ received: true });
}
