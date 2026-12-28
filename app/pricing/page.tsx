import type { Metadata } from "next";
import { PublicHeader } from "@/components/public-header";
import { LegalFooter } from "@/components/legal-footer";
import { PlanComparison } from "@/components/pricing-card";
import { betaAccessHref } from "@/lib/beta-config";
import { getDictionary, getLocale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Planes y precios",
  description: "Compara Gratis, Pro y Premium por clientes, documentos y facturación mensual.",
  alternates: { canonical: "/pricing" },
};

export default async function PricingPage() {
  const locale = await getLocale();
  const { pricing } = getDictionary(locale);
  return (
    <>
      <PublicHeader locale={locale} />
      <main id="main-content" tabIndex={-1} className="wrap py-12">
        <h1 className="section-title">{pricing.title}</h1>
        <p className="my-5 max-w-3xl text-zinc-600">{pricing.description}</p>
        <h2 className="sr-only">{pricing.comparison}</h2>
        <PlanComparison locale={locale} access={betaAccessHref} compare />
        <p className="mt-8 text-sm text-zinc-600">{pricing.downgrade}</p>
      </main>
      <LegalFooter />
    </>
  );
}
