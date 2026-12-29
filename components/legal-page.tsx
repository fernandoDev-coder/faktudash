import { approvedOwner } from "@/lib/analytics-config";
import { PublicHeader } from "./public-header";
import { LegalFooter } from "@/components/legal-footer";
import { getLocale } from "@/lib/i18n";

export async function LegalPage({
  title,
  updatedAt,
  children,
}: {
  title: string;
  updatedAt: string;
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  const es = locale === "es";
  return (
    <>
      <PublicHeader locale={locale} />
      <main id="main-content" tabIndex={-1} className="wrap max-w-3xl py-12">
        <article className="[overflow-wrap:anywhere]">
          <p className="eyeline">Legal</p>
          <h1 className="section-title mt-3">{title}</h1>
          <p className="mt-2 text-sm text-zinc-500">{es ? "Última actualización" : "Last updated"} · {updatedAt}</p>
          {!approvedOwner() && <p className="mt-5">{es ? "Borrador en revisión. La identificación del titular y los canales de contacto requieren validación. La analítica está desactivada." :
            "Draft under review. The operator’s identity and contact channels need verification. Analytics is disabled."}</p>}
          <div className="mt-8 space-y-8 leading-7 text-zinc-700 [&_a]:underline">{children}</div>
        </article>
      </main>
      <LegalFooter />
    </>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-zinc-950">{title}</h2>
      <div className="mt-2 space-y-2">{children}</div>
    </section>
  );
}
