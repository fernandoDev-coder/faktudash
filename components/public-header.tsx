import Link from "next/link";
import { BrandLogo } from "./brand-logo";
import { buttonClass } from "./button-styles";
import { LanguageSwitcher } from "./language-switcher";
import { getDictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n-config";

export function PublicHeader({ locale, demo = false }: { locale: Locale; demo?: boolean }) {
  const { common, home } = getDictionary(locale);
  return (
    <header className="public-bar">
      <div className="wrap">
        <BrandLogo href="/" />
        <nav aria-label={home.explore} className="public-links">
          {demo ? <>
            <a href="#quick-actions">{common.invoice}</a>
            <a href="#recent-invoices">{common.invoices}</a>
            <a href="#monthly-demo">{home.batch}</a>
          </> : <>
            <Link href="/#workflow">{home.how}</Link>
            <Link href="/pricing">{common.pricing}</Link>
            <Link href="/support">{locale === "es" ? "Ayuda" : "Help"}</Link>
          </>}
          <LanguageSwitcher locale={locale} labels={{ language: common.language, es: common.spanish, en: common.english }} />
        </nav>
        <Link data-cta={demo ? undefined : "login"} href={demo ? "/" : "/login"} className={buttonClass({ variant: "secondary", size: "sm" })}>
          {demo ? home.exit : common.login} <span aria-hidden="true">{demo ? "×" : "↗"}</span>
        </Link>
      </div>
    </header>
  );
}
