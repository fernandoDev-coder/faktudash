import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonClass } from "@/components/button-styles";
import { UpgradeBanner } from "@/components/upgrade-banner";
import { RecentDocuments } from "@/components/recent-documents";
import { getDictionary, getLocale } from "@/lib/i18n";
import { getCompanySetupStatus } from "@/lib/onboarding";
import {
  getClientCount,
  getCurrentMonthDocumentCount,
  getPlanLimits,
  getRemainingClientMessage,
  getRemainingDocumentMessage,
  hasPaidAccess,
  isNearLimit,
} from "@/lib/plan-limits";
import { getCurrentProfile } from "@/lib/profiles";
import { createClient, requireUser } from "@/lib/supabase/server";


export default async function DashboardPage() {
  const user = await requireUser();
  const profile = await getCurrentProfile();
  const locale = await getLocale();
  const t = getDictionary(locale);

  if (profile && !profile.onboarding_completed_at) {
    redirect("/welcome");
  }

  const supabase = await createClient();
  const limits = getPlanLimits(profile);
  const isPro = hasPaidAccess(profile);

  const [
    clients,
    documentsThisMonth,
    { count: invoices },
    { count: issued },
    { count: budgets },
    { data: recentInvoices },
    { data: recentBudgets },
    { data: company },
  ] = await Promise.all([
    getClientCount(supabase, user.id),
    getCurrentMonthDocumentCount(supabase, user.id),
    supabase
      .from("invoices")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .eq("document_type", "invoice"),
    supabase
      .from("invoices")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .eq("document_type", "invoice")
      .eq("status", "issued"),
    supabase
      .from("invoices")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .eq("document_type", "budget"),
    supabase
      .from("invoices")
      .select("id, invoice_number, month, year, status, total, communities(name)")
      .eq("owner_id", user.id)
      .eq("document_type", "invoice")
      .order("invoice_date", { ascending: false })
      .order("invoice_number", { ascending: false })
      .limit(5),
    supabase
      .from("invoices")
      .select("id, invoice_number, month, year, status, total, communities(name)")
      .eq("owner_id", user.id)
      .eq("document_type", "budget")
      .order("invoice_date", { ascending: false })
      .order("invoice_number", { ascending: false })
      .limit(5),
    supabase.from("company_settings").select("*").eq("owner_id", user.id).maybeSingle(),
  ]);

  const companyStatus = getCompanySetupStatus(company, { requireLogo: limits.companyLogo });
  const invoicesList = recentInvoices ?? [];
  const budgetsList = recentBudgets ?? [];
  const showClientWarning = limits.clients !== null && (clients >= limits.clients || isNearLimit(clients, limits.clients));
  const showDocumentWarning =
    limits.documentsPerMonth !== null &&
    (documentsThisMonth >= limits.documentsPerMonth || isNearLimit(documentsThisMonth, limits.documentsPerMonth));
  const clientWarning = showClientWarning ? getRemainingClientMessage(profile, clients, locale) : null;
  const documentWarning = showDocumentWarning ? getRemainingDocumentMessage(profile, documentsThisMonth, locale) : null;
  const reachedUsageLimit =
    (limits.clients !== null && clients >= limits.clients) ||
    (limits.documentsPerMonth !== null && documentsThisMonth >= limits.documentsPerMonth);

  const es = locale === "es";
  const page = t.pages.dashboard;
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">{page.title}</h1>
        <Link href={clients ? "/invoices/new" : "/clients/new"} className={buttonClass()}>
          <span aria-hidden="true">＋</span>{clients ? page.createInvoice : page.createClient}
        </Link>
      </header>

      {!companyStatus.completed ? (
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-amber-950">{t.pages.dashboard.completeCompanyTitle}</h2>
              <p className="mt-1 text-sm leading-6 text-amber-900">
                {t.pages.dashboard.completeCompanyPrefix} {companyStatus.missingFields.map((field) => field.label).join(", ")}.{" "}
                {t.pages.dashboard.completeCompanySuffix}
              </p>
            </div>
            <Link href="/settings/company" className={buttonClass({ variant: "warning", size: "full", className: "sm:w-auto" })}>
              {t.pages.dashboard.completeCompanyCta}
            </Link>
          </div>
        </section>
      ) : null}

      {reachedUsageLimit ? (
        <UpgradeBanner
          message={[clientWarning, documentWarning].filter(Boolean).join(" ") || (es ? "Has alcanzado un límite del plan." : "Plan limit reached.")}
          cta={t.common.viewPlans}
        />
      ) : null}

      <nav aria-label={page.quickLinks} className="flex flex-wrap gap-x-6 text-sm font-medium text-blue-700">
        {clients > 0 && <Link href="/clients/new" className="py-3 hover:underline">{page.createClient}</Link>}
        <Link href="/budgets/new" className="py-3 hover:underline">{page.createBudget}</Link>
        <Link href="/invoices/create-month" className="py-3 hover:underline">{page.monthlyBilling}</Link>
      </nav>

      <RecentDocuments locale={locale} documents={invoicesList} href="/invoices"
        emptyText={clients ? page.noInvoices : t.pages.invoices.noClient} />
      {budgetsList.length > 0 && <RecentDocuments locale={locale} budget documents={budgetsList}
        href="/budgets" emptyText={page.noBudgets} />}

      <section className="border-t border-zinc-200 pt-4 text-sm">
        {!reachedUsageLimit && (clientWarning || documentWarning) && (
          <p className="mb-3 font-medium">{[clientWarning, documentWarning].filter(Boolean).join(" ")}</p>
        )}
        <details>
          <summary className="cursor-pointer py-3 font-medium hover:text-blue-700">
            {page.documentsThisMonth} · {documentsThisMonth}{limits.documentsPerMonth !== null && ` / ${limits.documentsPerMonth}`}
          </summary>
          <dl className="mb-4 max-w-md space-y-3 tabular-nums">
            <div className="flex justify-between"><dt>{t.common.clients}</dt><dd>{clients} / {limits.clients ?? t.common.noLimitPro}</dd></div>
            <div className="flex justify-between"><dt>{page.invoicesCreated}</dt><dd>{invoices ?? 0} · {issued ?? 0} {page.pending}</dd></div>
            <div className="flex justify-between"><dt>{page.budgetsCreated}</dt><dd>{budgets ?? 0}</dd></div>
          </dl>
          <Link href="/settings/billing" className="font-medium text-blue-700 hover:underline">
            {isPro ? page.viewPlanLimits : t.common.viewPlans}
          </Link>
        </details>
      </section>
    </div>
  );
}
