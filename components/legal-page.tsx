import Link from "next/link";
import { PublicHeader } from "./public-header";
import { LegalFooter } from "./legal-footer";
import { CookieSettings } from "./consent";
import { getLocale } from "@/lib/i18n";
import { contactEmails } from "@/lib/beta-config";
import { documents, publicOwner } from "@/lib/legal";
import { publicMetadata } from "@/lib/seo";

type Kind = keyof typeof documents;

export async function legalMetadata(kind: Kind) {
  const lang = await getLocale() === "es" ? 0 : 1;
  const { title, sections } = documents[kind];
  return publicMetadata(`/legal/${kind}`, [title[lang], sections[0][lang + 2].split(". ")[0] + "."]);
}

export async function LegalPage({ kind }: { kind: Kind }) {
  const locale = await getLocale();
  const es = locale === "es";
  const { title, sections } = documents[kind];
  const owner = publicOwner();
  const email = kind === "aviso-legal" ? contactEmails.legal : kind === "terminos" ? contactEmails.support : contactEmails.privacy;

  return <>
    <PublicHeader locale={locale} />
    <main id="main-content" tabIndex={-1} className="wrap max-w-3xl py-12">
      <article className="[overflow-wrap:anywhere]">
        <p className="eyeline">Legal</p>
        <h1 className="section-title mt-3">{title[es ? 0 : 1]}</h1>
        <p className="mt-2 text-sm text-zinc-600">{es ? "Revisión del 29 de diciembre de 2026" : "Reviewed 29 December 2026"}</p>
        {!owner && <p className="balance mt-5">{es ? "Borrador para revisión. La identificación del titular y los canales de contacto requieren validación previa a la publicación." :
          "Draft for review. Operator details and contact channels require validation before publication."}</p>}
        <div className="mt-8 space-y-8 leading-7 text-zinc-700 [&_a]:underline">
          {!owner && kind === "aviso-legal" && <p>{es ? "Queda por determinar si deben publicarse el NIF y el domicilio en esta fase y antes de una posible comercialización." :
            "Tax ID and address disclosure requirements still need assessment for this phase and before any commercial launch."}</p>}
          {owner && (kind === "aviso-legal" || kind === "privacidad") && <section>
            <h2 className="text-xl font-semibold">{es ? "Titular y responsable" : "Operator and controller"}</h2>
            <p>{owner.name}</p>
          </section>}
          {sections.map(([heading, enHeading, text, enText]) => <section key={heading}>
            <h2 className="mb-2 text-xl font-semibold text-zinc-950">{es ? heading : enHeading}</h2>
            <p>{es ? text : enText}</p>
          </section>)}
          {kind === "privacidad" && <>
            <a className="block" href="https://www.aepd.es/">Agencia Española de Protección de Datos</a>
            <a className="block" href={"https://policies.google.com/technologies/partner-sites?hl=" + locale} rel="noreferrer">{es ? "Cómo usa Google los datos de sitios asociados" : "How Google uses partner site data"}</a>
          </>}
          {kind === "cookies" && <CookieSettings es={es} />}
          <div className="flex flex-wrap gap-5">
            {email && <a href={"mailto:" + email}>{email}</a>}
            {kind === "aviso-legal" && contactEmails.contact && <a href={"mailto:" + contactEmails.contact}>{contactEmails.contact}</a>}
            <Link href="/contact?reason=privacy">{es ? "Contacto de privacidad" : "Privacy contact"}</Link>
            {kind !== "terminos" && <Link href="/legal/terminos">{es ? "Términos de uso" : "Terms of use"}</Link>}
            <Link href="/pricing">{es ? "Planes" : "Plans"}</Link>
          </div>
        </div>
      </article>
    </main>
    <LegalFooter />
  </>;
}
