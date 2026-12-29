import { publicMetadata } from "@/lib/seo";
import { PublicHeader } from "@/components/public-header";
import { LegalFooter } from "@/components/legal-footer";
import { PlanComparison } from "@/components/pricing-card";
import Link from "next/link";
import { getDictionary, getLocale } from "@/lib/i18n";

export const generateMetadata = () => publicMetadata("/pricing");

export default async function PricingPage() {
  const locale = await getLocale();
  const es = locale === "es";
  const { pricing } = getDictionary(locale);
  return (
    <>
      <PublicHeader locale={locale} />
      <main id="main-content" tabIndex={-1} className="wrap py-12">
        <h1 className="section-title">{pricing.title}</h1>
        <p className="my-5 max-w-3xl text-zinc-600">{pricing.description}</p>
        <h2 className="sr-only">{pricing.comparison}</h2>
        <PlanComparison locale={locale} compare />
        <section className="mt-10 max-w-3xl space-y-3 leading-7">
          <h2 className="text-xl font-semibold">{es ? "¿Cómo se cuentan los documentos?" : "How are documents counted?"}</h2>
          <p>{es ? "Cada factura o presupuesto nuevo cuenta en el mes en que lo creas, incluso si lo guardas como borrador. Editarlo no consume otro documento. El mes cambia a medianoche UTC." :
            "Each new invoice or quote counts in the month you create it, including drafts. Editing it does not use another document. The month resets at midnight UTC."}</p>
          <p>{pricing.downgrade}</p>
          <Link className="text-link" href="/contact">{es ? "Consultar un plan o solicitar acceso" : "Ask about a plan or request access"}</Link>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}
