import Link from "next/link";
import { buttonClass } from "@/components/button-styles";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { PlanComparison } from "@/components/pricing-card";
import { betaAccessHref } from "@/lib/beta-config";
import { calculateTotals } from "@/lib/format";
import { getDictionary, getLocale } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n-config";

export default async function HomePage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const h = t.home;
  return (
    <>
      <PublicHeader locale={locale} />
      <main id="main-content" tabIndex={-1}>
        <section className="wrap cover">
          <div>
            <p className="eyeline">{h.eyebrow}</p>
            <h1>{h.title} <em>{h.emphasis}</em></h1>
            <p className="lead">{h.description}</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link href="/demo" className={buttonClass({ className: "hero-action" })}>{h.try} <span aria-hidden="true">→</span></Link>
              <Link href="/register" className="text-link">{t.common.createFreeAccount}</Link>
            </div>
            <p className="mt-4 text-sm text-zinc-600">{t.home.betaNotice}</p>
          </div>
          <InvoiceSample locale={locale} />
        </section>

        <section className="wrap chapter" id="plans">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="section-title">{h.plans}</h2>
            <Link className="text-link" href="/pricing" data-cta="plans">{t.pricing.comparison} →</Link>
          </div>
          <p className="mb-5 mt-2 max-w-4xl text-sm leading-6 text-zinc-600">{t.pricing.description}</p>
          <PlanComparison locale={locale} access={betaAccessHref} />
        </section>

        <section className="workflow" id="workflow">
          <div className="wrap split">
            <div>
              <p className="eyeline">{h.how}</p>
              <h2 className="section-title mt-4">{h.process}</h2>
              <p className="lead">{h.repeat}</p>
              <Link href="/demo#monthly-demo" className="text-link">{h.batchLink} →</Link>
            </div>
            <ol>
              {h.steps.map(([title, detail], i) => <li key={title}>
                <span aria-hidden="true">0{i + 1}</span>
                <div><h3 className="text-xl font-semibold">{title}</h3>
                  <p className="mt-2 leading-6 text-zinc-600">{detail}</p></div>
              </li>)}
            </ol>
          </div>
        </section>
        <section className="wrap split">
          <h2 className="section-title">{h.faqTitle}</h2>
          <div className="faq">
            {h.faqs.map(({ question, answer }) => <details key={question}>
              <summary>{question}</summary><p className="pb-5 leading-7 text-zinc-600">{answer}</p>
            </details>)}
          </div>
        </section>
        <section className="wrap chapter flex flex-wrap items-center justify-between gap-6">
          <h2 className="section-title">{h.closing}</h2>
          <Link href="/register" className={buttonClass()}>{t.common.createFreeAccount} →</Link>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}

function InvoiceSample({ locale }: { locale: Locale }) {
  const { common, home, months } = getDictionary(locale);
  const amount = 120;
  const { vatAmount, total } = calculateTotals(amount, 21);
  const money = new Intl.NumberFormat(locale === "es" ? "es-ES" : "en-GB", { style: "currency", currency: "EUR" }).format;
  return (
    <figure className="ledger-art" aria-label={home.sample}>
      <div className="paper">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-2xl tracking-tight">{common.invoice}</strong>
          <span className="font-mono text-xs">0018-2026</span>
        </div>
        <div className="paper-party">
          <div><span>{common.client}</span><b>Comunidad Alameda</b></div>
          <div><span>{common.period}</span><b>{months[4]} 2026</b></div>
        </div>
        <dl>
          <div><dt>{home.conceptValue}</dt><dd>{money(amount)}</dd></div>
          <div><dt>{common.vat} (21 %)</dt><dd>{money(vatAmount)}</dd></div>
          <div><dt>{common.total}</dt><dd>{money(total)}</dd></div>
        </dl>
      </div>
      <figcaption>{home.sample}</figcaption>
    </figure>
  );
}
