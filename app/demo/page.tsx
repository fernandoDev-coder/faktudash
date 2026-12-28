import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { SampleInvoice } from "@/components/invoice-form";
import { LanguageSwitcher } from "@/components/language-switcher";
import { MonthlyDemo } from "@/components/monthly-demo";
import { getDictionary, getLocale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Demo de facturación",
  robots: { index: false, follow: false },
};

export default async function DemoPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const es = locale === "es";
  const recent = t.pages.dashboard.recentInvoices;
  const monthly = t.pages.dashboard.monthlyBilling;
  const price = new Intl.NumberFormat(es ? "es-ES" : "en-GB", { style: "currency", currency: "EUR" });
  const examples = [
    { client: "Comunidad Alameda", number: "0018-2026", total: 145.20, status: t.statuses.issued },
    { client: "Estudio Norte", number: "0017-2026", total: 363, status: t.statuses.issued },
    { client: "Jardines del Sur", number: "0016-2026", total: 217.80, status: t.statuses.draft },
  ];
  return (
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-5xl px-4 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 py-4">
        <BrandLogo href="/" />
        <LanguageSwitcher locale={locale} labels={{ language: t.common.language, es: t.common.spanish, en: t.common.english }} />
      </header>
      <div id="dashboard" className="py-6 sm:py-10">
        <h1 className="text-3xl font-semibold tracking-tight">{es ? "Factura de ejemplo" : "Sample invoice"}</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          {es ? "Prueba con datos ficticios. Los cambios no se guardan ni se emite ninguna factura." : "Use fictional data. Changes are not saved and no invoice is issued."}
        </p>
        <nav id="quick-actions" className="mt-3 flex flex-wrap gap-x-6 text-sm font-medium text-blue-700" aria-label={t.experience.navigation}>
          <a className="py-2 hover:underline" href="#monthly-demo">{monthly}</a>
          <a className="py-2 hover:underline" href="#recent-invoices">{recent}</a>
        </nav>
      </div>
      <div className="border-t-4 border-blue-700 bg-app-surface px-4 py-5 sm:p-8">
        <SampleInvoice labels={t.forms.document} concept={t.home.conceptValue} reset={es ? "Restablecer ejemplo" : "Reset example"} />
      </div>
      <p className="mt-5 text-sm">
        {es ? "¿Quieres guardar tus facturas?" : "Want to save your invoices?"}{" "}
        <Link href="/register" className="font-semibold text-blue-700 hover:underline">{t.common.createFreeAccount}</Link>
      </p>
      <section id="recent-invoices" className="my-12">
        <h2 className="mb-4 text-xl font-semibold">{recent}</h2>
        <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
          {examples.map((doc) => (
            <li key={doc.number} className="grid grid-cols-2 items-center gap-x-4 gap-y-1 py-4 text-sm sm:grid-cols-[2fr_1fr_1fr_1fr]">
              <span className="font-medium">{doc.client}</span>
              <span className="text-right font-semibold tabular-nums sm:order-last">{price.format(doc.total)}</span>
              <span className="text-zinc-600">{doc.number}</span>
              <span className="text-right text-zinc-600 sm:text-left">{doc.status}</span>
            </li>
          ))}
        </ul>
      </section>
      <MonthlyDemo locale={locale} labels={t.forms.monthly} months={t.months} />
    </main>
  );
}
