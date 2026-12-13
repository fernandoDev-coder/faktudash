import type Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, ProfilePlan } from "./types";

export async function syncSubscription(admin: SupabaseClient<Database>, subscription: Stripe.Subscription, fallbackOwnerId: string | null) {
  const customerId = getCustomerId(subscription.customer);
  const ownerId = subscription.metadata.owner_id || fallbackOwnerId || (await findOwnerByCustomerId(admin, customerId));

  if (!ownerId) {
    throw new Error(`No se pudo resolver el usuario de la suscripcion ${subscription.id}.`);
  }

  const firstItem = subscription.items.data[0];
  const currentPeriodEnd = firstItem?.current_period_end
    ? new Date(firstItem.current_period_end * 1000).toISOString()
    : null;
  const priceId = firstItem?.price.id ?? null;
  const status = subscription.status;
  const subscriptionPlan = getSubscriptionPlan(subscription);
  const paidPlan = isActiveSubscription(status) ? subscriptionPlan : "starter";

  const { error: subscriptionError } = await admin.from("subscriptions").upsert(
    {
      owner_id: ownerId,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      stripe_price_id: priceId,
      plan: subscriptionPlan,
      status,
      current_period_end: currentPeriodEnd,
      cancel_at_period_end: subscription.cancel_at_period_end,
    },
    { onConflict: "stripe_subscription_id" },
  );

  if (subscriptionError) throw new Error("No se pudo guardar la suscripción.");

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("plan,is_super_admin,has_lifetime_access")
    .eq("id", ownerId)
    .maybeSingle();

  if (profileError || !profile) throw new Error("No se pudo consultar el perfil de facturación.");

  const nextPlan: ProfilePlan =
    profile?.is_super_admin || profile?.has_lifetime_access ? profile.plan : paidPlan;

  const { error: updateError } = await admin
    .from("profiles")
    .update({
      plan: nextPlan,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscription.id,
      subscription_status: status,
      subscription_current_period_end: currentPeriodEnd,
    })
    .eq("id", ownerId);
  if (updateError) throw new Error("No se pudo actualizar el perfil de facturación.");
}

async function findOwnerByCustomerId(admin: SupabaseClient<Database>, customerId: string) {
  const { data, error } = await admin
    .from("profiles")
    .select("id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();

  if (error) throw new Error("No se pudo resolver el cliente de facturación.");
  return data?.id ?? null;
}

function getCustomerId(customer: string | Stripe.Customer | Stripe.DeletedCustomer) {
  return typeof customer === "string" ? customer : customer.id;
}

function isActiveSubscription(status: string) {
  return status === "active" || status === "trialing";
}

function getSubscriptionPlan(subscription: Stripe.Subscription): Exclude<ProfilePlan, "starter"> {
  return subscription.metadata.plan === "premium" ? "premium" : "pro";
}
