import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { buttonClass } from "@/components/button-styles";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LegalFooter } from "@/components/legal-footer";
import { calculateTotals } from "@/lib/format";
import { getDictionary, getLocale } from "@/lib/i18n";

export default async function HomePage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const es = locale === "es";
  const price = new Intl.NumberFormat(es ? "es-ES" : "en-GB", { style: "currency", currency: "EUR" });
  const base = 120;
  const { vatAmount, total } = calculateTotals(base, 21);

  return (
    <main id="main-content" tabIndex={-1} className="home-intro mx-auto w-full max-w-6xl px-5 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-4">
        <BrandLogo href="/" />
        <nav className="flex flex-wrap items-center gap-x-5 text-sm font-medium">
          <Link href="/pricing" className="py-3 hover:underline">{t.common.pricing}</Link>
          <Link href="/login" className="py-3 text-blue-700 hover:underline">{t.common.login}</Link>
          <div className="hidden sm:block">
            <LanguageSwitcher locale={locale} labels={{ language: t.common.language, es: t.common.spanish, en: t.common.english }} />
          </div>
        </nav>
      </header>

      <section className="grid items-center gap-10 py-9 sm:py-16 lg:grid-cols-[1fr_0.95fr] lg:gap-16 lg:py-24">
        <div>
          <p className="text-sm font-semibold text-blue-700">{t.home.eyebrow}</p>
          <h1 className="mt-4 text-4xl font-semibold leading-[1.08] sm:text-6xl">{t.home.title}</h1>
          <p className="mt-5 max-w-md text-base leading-7 text-zinc-600 sm:text-lg">{t.home.description}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/demo" className={buttonClass()}>
              {es ? "Probar con una factura" : "Try a sample invoice"} <span aria-hidden="true">→</span>
            </Link>
            <Link href="/register" className="py-3 text-sm font-semibold text-blue-700 hover:underline">
              {t.common.createFreeAccount}
            </Link>
          </div>
          <p className="mt-3 text-sm text-zinc-600">{t.home.betaNotice}</p>
        </div>

        <figure className="min-w-0 border-t-4 border-blue-700 bg-white p-5 text-sm shadow-[0_12px_42px_-14px_#24243c33] sm:p-9">
          <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold tracking-tight">{t.common.invoice}</span>
            <span className="font-mono text-zinc-600">{es ? "Ejemplo" : "Example"} · 0018-2026</span>
          </figcaption>
          <div className="my-7 flex flex-wrap justify-between gap-3">
            <div>
              <p className="text-zinc-600">{t.common.client}</p>
              <p className="mt-1 font-semibold">Comunidad Alameda</p>
            </div>
            <div>
              <p className="text-zinc-600">{es ? "Fecha" : "Date"}</p>
              <p className="mt-1 font-semibold">{es ? "28 mayo 2026" : "28 May 2026"}</p>
            </div>
          </div>
          <dl className="space-y-4 tabular-nums">
            <div className="flex justify-between gap-4 border-y border-zinc-200 py-5">
              <dt>{t.home.conceptValue}</dt><dd className="font-medium">{price.format(base)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-zinc-600">
              <dt>{t.common.vat} (21 %)</dt><dd>{price.format(vatAmount)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 font-semibold">
              <dt>{t.common.total}</dt><dd className="text-2xl text-blue-700">{price.format(total)}</dd>
            </div>
          </dl>
        </figure>
      </section>

      <section className="grid gap-5 border-t border-zinc-300 py-10 md:grid-cols-[1fr_2fr] md:gap-14 md:py-14">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">{t.home.faqTitle}</h2>
          <Link href="/demo#monthly-demo" className="mt-3 inline-block py-2 text-sm font-medium text-blue-700 hover:underline">
            {es ? "Probar la facturación mensual" : "Try monthly invoicing"} <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="divide-y divide-zinc-200">
          {t.home.faqs.map((faq) => (
            <details key={faq.question}>
              <summary className="cursor-pointer py-4 font-medium hover:text-blue-700">{faq.question}</summary>
              <p className="max-w-prose pb-5 text-sm leading-6 text-zinc-600">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
      <div className="mb-4 sm:hidden">
        <LanguageSwitcher locale={locale} labels={{ language: t.common.language, es: t.common.spanish, en: t.common.english }} />
      </div>
      <LegalFooter />
    </main>
  );
}
