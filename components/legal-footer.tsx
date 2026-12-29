import { CookieSettings } from "./consent";
import Link from "next/link";
import { contactEmails, contactHref } from "@/lib/beta-config";
import { getDictionary, getLocale } from "@/lib/i18n";

export async function LegalFooter({ className = "" }: { className?: string }) {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const legalLinks = [
    { href: "/legal/aviso-legal", label: t.legalFooter.legalNotice },
    { href: "/legal/privacidad", label: t.legalFooter.privacy },
    { href: "/legal/cookies", label: t.legalFooter.cookies },
    { href: "/legal/terminos", label: t.legalFooter.terms },
  ];
  const contactLinks = [
    { href: "/contact", label: t.legalFooter.contact },
    { href: contactHref(contactEmails.support), label: `${t.legalFooter.support}: ${contactEmails.support}` },
    { href: contactHref(contactEmails.legal), label: `${t.legalFooter.legalContact}: ${contactEmails.legal}` },
    { href: contactHref(contactEmails.privacy), label: `${t.legalFooter.privacyContact}: ${contactEmails.privacy}` },
  ];

  return (
    <footer className={`border-t border-zinc-200 bg-app-surface ${className}`}>
      <div className="wrap flex flex-col gap-5 py-9 text-sm text-zinc-500 [overflow-wrap:anywhere]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p>{t.legalFooter.rights}</p>
          <nav className="flex flex-wrap gap-x-4 gap-y-2">
            {legalLinks.map((link) => (
              <Link key={link.href} href={link.href} className="py-1 hover:text-zinc-950 hover:underline">
                {link.label}
              </Link>
            ))}
            <CookieSettings es={locale === "es"} />
          </nav>
        </div>
        <nav className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
          {contactLinks.map((link) => (
            <Link key={`${link.href}-${link.label}`} href={link.href} className="py-1 hover:text-zinc-950 hover:underline">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
