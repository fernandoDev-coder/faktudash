import { canUseAuthEnvironment } from "@/lib/supabase/environment";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";
import { syncSubscription } from "@/lib/stripe-subscription";

export async function POST(request: Request) {
  if (!canUseAuthEnvironment()) return NextResponse.json({ error: "Servicio no disponible." }, { status: 503 });
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Webhook no configurado." }, { status: 400 });
  }

  const stripe = getStripe();
  const body = await request.text();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Firma de Stripe invalida." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error: eventError } = await admin.from("billing_events").insert({
    event_id: event.id,
    type: event.type,
    payload: event as unknown,
  });

  if (eventError?.code === "23505") {
    const { data: storedEvent, error: storedEventError } = await admin
      .from("billing_events")
      .select("processed_at")
      .eq("event_id", event.id)
      .maybeSingle();

    if (storedEventError || !storedEvent) {
      return NextResponse.json({ error: "No se pudo comprobar el evento de facturación." }, { status: 500 });
    }

    if (storedEvent.processed_at) {
      return NextResponse.json({ received: true, duplicate: true });
    }
  }

  if (eventError && eventError.code !== "23505") {
    return NextResponse.json({ error: "No se pudo registrar el evento de facturación." }, { status: 500 });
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
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await syncSubscription(admin, event.data.object as Stripe.Subscription, null);
        break;
      }
    }
  } catch (error) {
    await admin
      .from("billing_events")
      .update({ processing_error: (error as Error).message })
      .eq("event_id", event.id);

    return NextResponse.json({ error: "No se pudo procesar el evento de facturación. Stripe puede reintentarlo." }, { status: 500 });
  }

  const { error: completionError } = await admin
    .from("billing_events")
    .update({ processed_at: new Date().toISOString(), processing_error: null })
    .eq("event_id", event.id);

  if (completionError) {
    return NextResponse.json({ error: "No se pudo confirmar el evento de facturación." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
