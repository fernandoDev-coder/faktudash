import { betaAccessHref } from "@/lib/beta-config";
import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public-header";
import { LegalFooter } from "@/components/legal-footer";
import { RecentDocuments } from "@/components/recent-documents";
import { SampleInvoice } from "@/components/invoice-form";
import { MonthlyDemo } from "@/components/monthly-demo";
import { buttonClass } from "@/components/button-styles";
import { getDictionary, getLocale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Demo de facturación",
  robots: { index: false, follow: false },
};

const examples = [
  { id: "18", communities: { name: "Comunidad Alameda" }, total: 145.20, status: "issued" },
  { id: "17", communities: { name: "Comunidad Norte" }, total: 363, status: "issued" },
  { id: "16", communities: { name: "Comunidad Sur" }, total: 217.80, status: "draft" },
] as const;

export default async function DemoPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const page = t.pages.dashboard;
  return (
    <>
      <PublicHeader locale={locale} demo />
      <main id="main-content" tabIndex={-1} className="wrap max-w-5xl space-y-10 py-8">
        <header id="dashboard">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-3xl font-semibold">{page.title} · Demo</h1>
            <Link href={betaAccessHref} className={buttonClass()}>{t.common.requestAccess}</Link>
          </div>
          <p className="mt-3 text-sm text-zinc-600">{page.sampleNotice}</p>
          <nav className="mt-3 flex flex-wrap gap-x-6 text-sm" aria-label={page.quickLinks}>
            <a className="text-link" href="#quick-actions">{page.createInvoice} ↓</a>
            <a className="text-link" href="#monthly-demo">{page.monthlyBilling}</a>
          </nav>
        </header>
        <RecentDocuments locale={locale} documents={examples.map(doc => ({
          ...doc, month: 5, year: 2026, invoice_number: `00${doc.id}-2026`,
        }))} />
        <section id="quick-actions" className="sheet">
          <h2 className="mb-5 text-2xl font-semibold">{t.home.sample}</h2>
          <SampleInvoice labels={t.forms.document} concept={t.home.conceptValue} reset={page.resetSample} />
        </section>
        <MonthlyDemo locale={locale} labels={t.forms.monthly} months={t.months} />
      </main>
      <LegalFooter />
    </>
  );
}
