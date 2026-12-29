import Link from "next/link";
import { contactEmails } from "@/lib/beta-config";
import { getDictionary, getLocale } from "@/lib/i18n";
import { CookieSettings } from "./consent";

export async function LegalFooter({ className = "" }: { className?: string }) {
  const locale = await getLocale();
  const es = locale === "es";
  const { legalFooter: t } = getDictionary(locale);
  const links = [
    ["/legal/aviso-legal", t.legalNotice], ["/legal/privacidad", t.privacy],
    ["/legal/cookies", t.cookies], ["/legal/terminos", t.terms],
    ["/legal/beta", es ? "Condiciones de acceso" : "Access terms"],
    ["/legal/encargo", es ? "Encargo de tratamiento" : "Data processing"],
  ];
  return <footer className={`border-t border-zinc-200 bg-app-surface ${className}`}>
    <div className="wrap space-y-3 py-9 text-sm text-zinc-600 [overflow-wrap:anywhere]">
      <nav aria-label={es ? "Atención" : "Assistance"} className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link className="text-link" href="/support">{t.support}</Link>
        <Link className="text-link" href="/contact">{t.contact}</Link>
        {[contactEmails.contact, contactEmails.legal, contactEmails.support, contactEmails.privacy].filter(Boolean).map(email =>
          <a key={email} href={"mailto:" + email} className="underline">{email}</a>)}
      </nav>
      <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {links.map(([href, label]) => <Link key={href} href={href} className="py-2 hover:underline">{label}</Link>)}
        <CookieSettings es={es} />
      </nav>
      <p>{t.rights}</p>
    </div>
  </footer>;
}
