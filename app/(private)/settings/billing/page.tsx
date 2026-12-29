import { PlanComparison } from "@/components/pricing-card";
import Link from "next/link";
import { createCheckoutSessionAction, createCustomerPortalSessionAction } from "@/app/actions/billing";
import { buttonClass } from "@/components/button-styles";
import { Message } from "@/components/message";
import { arePaymentsEnabled, betaAccessHref, isBetaMode } from "@/lib/beta-config";
import { getDictionary, getLocale } from "@/lib/i18n";
import {
  getClientCount,
  getCurrentMonthDocumentCount,
  getEffectivePlan,
  getPlanLimits,
} from "@/lib/plan-limits";
import { getCurrentProfile } from "@/lib/profiles";
import { createClient, requireUser } from "@/lib/supabase/server";

export default async function BillingSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const user = await requireUser();
  const profile = await getCurrentProfile();
  const { message } = await searchParams;
  const locale = await getLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();
  const limits = getPlanLimits(profile);
  const effectivePlan = getEffectivePlan(profile);
  const hasPaidPlan = effectivePlan !== "starter";
  const paymentsAvailable = arePaymentsEnabled() && !isBetaMode();

  const [{ data: subscription }, clients, documentsThisMonth] = await Promise.all([
    supabase
      .from("subscriptions")
      .select("*")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    getClientCount(supabase, user.id),
    getCurrentMonthDocumentCount(supabase, user.id),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{t.pages.billing.title}</h1>
          <p className="mt-1 text-sm text-zinc-600">{t.pages.billing.description}</p>
        </div>
        <PlanBadge plan={effectivePlan} freeLabel={t.pages.billing.freePlan} premiumLabel={t.pages.billing.premiumTitle} />
      </div>

      <Message text={message} />

      {!paymentsAvailable ? (
        <section className="rounded-lg border border-blue-200 bg-blue-50 p-5 text-sm leading-6 text-blue-950">
          <p className="font-semibold">{t.pages.billing.betaMode}</p>
          <p className="mt-1">{t.pages.billing.betaPaymentNotice}</p>
        </section>
      ) : null}

      <section className="grid grid-cols-2 gap-x-5 lg:grid-cols-4">
        <Metric label={t.common.clients} value={`${clients}${limits.clients === null ? "" : ` / ${limits.clients}`}`} />
        <Metric
          label={t.pages.billing.documentsThisMonth}
          value={`${documentsThisMonth}${limits.documentsPerMonth === null ? "" : ` / ${limits.documentsPerMonth}`}`}
        />
        <Metric label={t.pages.billing.monthlyBulk} value={limits.monthlyBulkInvoices ? t.common.included : "Premium"} />
        <Metric label={t.pages.billing.logoDocuments} value={limits.companyLogo ? t.common.included : "Pro"} />
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-semibold">{t.pricing.comparison}</h2>
        <p className="text-sm text-zinc-600">{t.pricing.description}</p>
        <PlanComparison locale={locale} access={betaAccessHref} actions={(plan) => {
          if (plan === effectivePlan || (plan === "premium" && effectivePlan === "enterprise")) {
            return <strong>{t.pages.billing.currentPlan}</strong>;
          }
          if (plan === "starter" || (plan === "pro" && hasPaidPlan)) return null;
          const style = buttonClass({ variant: plan === "pro" ? "primary" : "secondary", size: "full" });
          return paymentsAvailable ? (
            <form action={createCheckoutSessionAction}>
              <input type="hidden" name="plan" value={plan} />
              <button className={style}>{plan === "pro" ? t.pages.billing.choosePro : t.pages.billing.choosePremium}</button>
            </form>
          ) : <Link className={style} href={betaAccessHref + "&plan=" + plan}>{t.common.requestAccess}</Link>;
        }} />
        <p className="text-sm text-zinc-600">{t.pricing.downgrade}</p>
        <div className="min-w-0 border-t border-zinc-200 py-5 [overflow-wrap:anywhere]">
          <p className="text-sm text-zinc-600">{t.pages.billing.currentStatus}</p>
          <p className="mt-1 text-lg font-semibold text-zinc-950">
            {hasPaidPlan ? `${getPlanLabel(effectivePlan, t.pages.billing.premiumTitle)} ${t.pages.billing.activeSuffix}` : t.pages.billing.freePlan}
          </p>
          {subscription ? (
            <p className="mt-2 text-xs text-zinc-500">
              Stripe: {subscription.status}
              {subscription.current_period_end
                ? ` ${t.pages.billing.until} ${new Date(subscription.current_period_end).toLocaleDateString(locale === "es" ? "es-ES" : "en-US")}`
                : ""}
            </p>
          ) : null}
          <div className="mt-4">
            {hasPaidPlan && profile?.stripe_customer_id ? (
              paymentsAvailable ? (
                <form action={createCustomerPortalSessionAction}>
                  <button className={buttonClass({ variant: "primary", size: "full" })}>{t.pages.billing.manageSubscription}</button>
                </form>
              ) : (
                <p className="text-sm text-zinc-500">{t.pages.billing.betaPaymentNotice}</p>
              )
            ) : (
              <p className="text-sm text-zinc-500">{t.pages.billing.choosePlanHint}</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 border-t border-zinc-200 py-5 [overflow-wrap:anywhere]">
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-zinc-950">{value}</p>
    </div>
  );
}

function PlanBadge({
  plan,
  freeLabel,
  premiumLabel,
}: {
  plan: ReturnType<typeof getEffectivePlan>;
  freeLabel: string;
  premiumLabel: string;
}) {
  const isPaid = plan !== "starter";

  return (
    <span
      className={`inline-flex rounded-md border px-3 py-1.5 text-sm font-semibold ${
        isPaid ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-zinc-200 bg-app-surface text-zinc-700"
      }`}
    >
      {plan === "starter" ? freeLabel : getPlanLabel(plan, premiumLabel)}
    </span>
  );
}

function getPlanLabel(plan: ReturnType<typeof getEffectivePlan>, premiumLabel: string) {
  if (plan === "pro") {
    return "Pro";
  }

  return premiumLabel;
}
