import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonClass } from "@/components/button-styles";
import { UpgradeBanner } from "@/components/upgrade-banner";
import { StatusBadge } from "@/components/status-badge";
import { money } from "@/lib/format";
import { getDictionary, getLocale, type Dictionary } from "@/lib/i18n";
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
import type { InvoiceWithCommunity } from "@/lib/types";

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
      .select("*, communities(id,name,tax_id,city)")
      .eq("owner_id", user.id)
      .eq("document_type", "invoice")
      .order("invoice_date", { ascending: false })
      .order("invoice_number", { ascending: false })
      .limit(5),
    supabase
      .from("invoices")
      .select("*, communities(id,name,tax_id,city)")
      .eq("owner_id", user.id)
      .eq("document_type", "budget")
      .order("invoice_date", { ascending: false })
      .order("invoice_number", { ascending: false })
      .limit(5),
    supabase.from("company_settings").select("*").eq("owner_id", user.id).maybeSingle(),
  ]);

  const companyStatus = getCompanySetupStatus(company, { requireLogo: limits.companyLogo });
  const invoicesList = (recentInvoices ?? []) as InvoiceWithCommunity[];
  const budgetsList = (recentBudgets ?? []) as InvoiceWithCommunity[];
  const showClientWarning = limits.clients !== null && (clients >= limits.clients || isNearLimit(clients, limits.clients));
  const showDocumentWarning =
    limits.documentsPerMonth !== null &&
    (documentsThisMonth >= limits.documentsPerMonth || isNearLimit(documentsThisMonth, limits.documentsPerMonth));
  const clientWarning = showClientWarning ? getRemainingClientMessage(profile, clients) : null;
  const documentWarning = showDocumentWarning ? getRemainingDocumentMessage(profile, documentsThisMonth) : null;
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
          cta={t.common.upgradeToPro}
        />
      ) : null}

      <nav aria-label={page.quickLinks} className="flex flex-wrap gap-x-6 text-sm font-medium text-blue-700">
        {clients > 0 && <Link href="/clients/new" className="py-3 hover:underline">{page.createClient}</Link>}
        <Link href="/budgets/new" className="py-3 hover:underline">{page.createBudget}</Link>
        <Link href="/invoices/create-month" className="py-3 hover:underline">{page.monthlyBilling}</Link>
      </nav>

      <RecentDocuments title={page.recentInvoices} documents={invoicesList} href="/invoices"
        emptyText={clients ? page.noInvoices : t.pages.invoices.noClient} t={t} es={es} />
      {budgetsList.length > 0 && <RecentDocuments title={page.recentBudgets} documents={budgetsList}
        href="/budgets" emptyText={page.noBudgets} t={t} es={es} />}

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

function RecentDocuments({ title, documents, href, emptyText, t, es }: {
  title: string;
  documents: InvoiceWithCommunity[];
  href: string;
  emptyText: string;
  t: Dictionary;
  es: boolean;
}) {
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-xl font-semibold">{title}</h2>
        <Link href={href} className="py-3 text-sm font-medium text-blue-700 hover:underline">
          {es ? "Ver todo" : "View all"} <span className="sr-only">{title}</span> <span aria-hidden="true">→</span>
        </Link>
      </div>
      {documents.length ? (
        <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
          {documents.map((doc) => (
            <li key={doc.id}>
              <Link href={`${href}/${doc.id}/${href === "/invoices" && doc.status !== "draft" ? "print" : "edit"}`}
                className="grid min-w-0 grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-4 text-sm hover:bg-app-surface md:grid-cols-[2fr_1fr_auto_1fr]">
                <span className="min-w-0 [overflow-wrap:anywhere] font-semibold">{doc.communities?.name || t.common.unnamedClient}</span>
                <span className="text-right font-semibold tabular-nums md:order-last">{money(doc.total)}</span>
                <span className="min-w-0 [overflow-wrap:anywhere] text-zinc-600">
                  {doc.invoice_number} · {t.months[doc.month - 1]} {doc.year}
                </span>
                <span className="justify-self-end"><StatusBadge status={doc.status} labels={t.statuses} /></span>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="border-t border-zinc-200 py-5 text-sm text-zinc-600">{emptyText}</p>}
    </section>
  );
}
