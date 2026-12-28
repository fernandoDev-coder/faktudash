import Link from "next/link";
import { completeOnboardingAction } from "@/app/actions/auth";
import { buttonClass } from "@/components/button-styles";
import { FormButton } from "@/components/form-button";
import { getDictionary, getLocale } from "@/lib/i18n";
import { getCompanySetupStatus } from "@/lib/onboarding";
import { getPlanLimits } from "@/lib/plan-limits";
import { getCurrentProfile } from "@/lib/profiles";
import { createClient, requireUser } from "@/lib/supabase/server";

export default async function WelcomePage() {
  const user = await requireUser();
  const profile = await getCurrentProfile();
  const locale = await getLocale();
  const t = getDictionary(locale);
  const supabase = await createClient();

  const [{ count: communities }, { count: invoices }, { data: company }, { data: latestInvoice }] = await Promise.all([
    supabase.from("communities").select("id", { count: "exact", head: true }).eq("owner_id", user.id),
    supabase
      .from("invoices")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .eq("document_type", "invoice"),
    supabase.from("company_settings").select("*").eq("owner_id", user.id).maybeSingle(),
    supabase
      .from("invoices")
      .select("id")
      .eq("owner_id", user.id)
      .eq("document_type", "invoice")
      .order("invoice_date", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  const limits = getPlanLimits(profile);
  const companyStatus = getCompanySetupStatus(company, { requireLogo: limits.companyLogo });
  const hasClient = (communities ?? 0) > 0;
  const hasInvoice = (invoices ?? 0) > 0;

  const checklist = [
    {
      title: t.pages.welcome.companyTitle,
      description: companyStatus.completed
        ? t.pages.welcome.companyReady
        : `${t.pages.welcome.missing} ${companyStatus.missingFields.map((field) => field.label).join(", ")}.`,
      href: "/settings/company",
      done: companyStatus.completed,
      cta: t.pages.welcome.companyCta,
    },
    {
      title: t.pages.welcome.clientTitle,
      description: t.pages.welcome.clientDescription,
      href: "/clients/new",
      done: hasClient,
      cta: t.pages.welcome.clientCta,
    },
    {
      title: t.pages.welcome.invoiceTitle,
      description: t.pages.welcome.invoiceDescription,
      href: hasClient ? "/invoices/new" : "/clients/new",
      done: hasInvoice,
      cta: hasClient ? t.pages.welcome.invoiceCta : t.pages.welcome.invoiceNeedsClient,
    },
  ];

  const next = checklist.findIndex((step) => !step.done);
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">{t.pages.welcome.title}</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-600">
          {profile?.is_super_admin ? t.pages.welcome.adminDescription : t.pages.welcome.description}
        </p>
      </header>
      <ol className="divide-y divide-zinc-200 border-y border-zinc-200">
        {checklist.map((item, index) => (
          <li key={item.title} className="flex items-start gap-4 py-6">
            <span className="mt-0.5 font-semibold text-blue-700" aria-hidden="true">{item.done ? "✓" : index + 1}</span>
            <div className="flex min-w-0 flex-1 flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold">{item.title}{item.done && <span className="sr-only"> · {t.pages.welcome.done}</span>}</h2>
                <p className="mt-1 text-sm leading-6 text-zinc-600">{item.description}</p>
              </div>
              <Link href={item.href} className={buttonClass({ variant: index === next ? "primary" : "ghost", className: "sm:shrink-0" })}>
                {item.cta}
              </Link>
            </div>
          </li>
        ))}
      </ol>
      {latestInvoice?.id && (
        <Link href={`/invoices/${latestInvoice.id}/print`} className="inline-block py-2 text-sm font-medium text-blue-700 hover:underline">
          {t.pages.welcome.printCta}
        </Link>
      )}
      <form action={completeOnboardingAction}>
        <FormButton pendingText={t.common.saving} variant={next === -1 ? "primary" : "secondary"}>
          {t.pages.welcome.complete}
        </FormButton>
      </form>
    </div>
  );
}
