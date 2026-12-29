import { headers } from "next/headers";
import { publicMetadata } from "@/lib/seo";
import Link from "next/link";
import { buttonClass } from "@/components/button-styles";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { PlanComparison } from "@/components/pricing-card";
import { betaAccessHref } from "@/lib/beta-config";
import { getDictionary, getLocale } from "@/lib/i18n";

export const generateMetadata = () => publicMetadata("/");

export default async function HomePage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const h = t.home;
  return (
    <>
      <script type="application/ld+json" nonce={(await headers()).get("x-nonce") ?? undefined}
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          "@context": "https://schema.org", "@type": "WebApplication", name: "FaktuDash",
          url: "https://www.faktudash.com/", applicationCategory: "BusinessApplication",
          operatingSystem: "Web", inLanguage: ["es", "en"], description: h.description,
        }).replaceAll("<", "\\u003c") }} />
      <PublicHeader locale={locale} />
      <main id="main-content" tabIndex={-1}>
        <section className="wrap cover">
          <div>
            <p className="eyeline">{h.eyebrow}</p>
            <h1>{h.title} <em>{h.emphasis}</em></h1>
            <p className="lead">{h.description}</p>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              <Link href={betaAccessHref} data-cta="access" className={buttonClass({ className: "hero-action" })}>{t.common.requestAccess} <span aria-hidden="true">→</span></Link>
              <Link href="#plans" data-cta="plans" className="text-link">{t.common.viewPlans}</Link>
            </div>
            <Link href="/legal/beta" className="mt-4 inline-block text-sm text-zinc-600 underline underline-offset-4">{t.home.betaNotice}</Link>
          </div>
        </section>

        <section className="wrap chapter" id="plans">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="section-title">{h.plans}</h2>
            <Link className="text-link" href="/pricing">{t.pricing.comparison} →</Link>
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
              <Link href="/support#monthly" className="text-link">{h.batchLink} →</Link>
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
          <Link href={betaAccessHref} data-cta="access" className={buttonClass()}>{t.common.requestAccess} →</Link>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}
