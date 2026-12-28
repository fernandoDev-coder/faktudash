import { NavLink } from "@/components/nav-link";
import { logoutAction } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand-logo";
import { buttonClass } from "@/components/button-styles";
import { LanguageSwitcher } from "@/components/language-switcher";
import { MobileNavigation } from "@/components/mobile-navigation";
import { getDictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n-config";

const navItems = [
  { href: "/dashboard", key: "dashboard" },
  { href: "/invoices", key: "invoices" },
  { href: "/clients", key: "clients" },
  { href: "/budgets", key: "budgets" },
  { href: "/expenses", key: "expenses" },
  { href: "/settings/company", key: "company" },
  { href: "/settings/billing", key: "plan" },
  { href: "/settings/account", key: "account" },
] as const;

type NavKey = (typeof navItems)[number]["key"] | "users";

export function AppShell({
  children,
  email,
  locale,
  showAdminLink = false,
}: {
  children: React.ReactNode;
  email?: string | null;
  locale: Locale;
  showAdminLink?: boolean;
}) {
  const t = getDictionary(locale);
  const visibleNavItems: Array<{ href: string; key: NavKey }> = showAdminLink
    ? [...navItems, { href: "/admin/users", key: "users" }]
    : [...navItems];
  const languageLabels = { language: t.common.language, es: t.common.spanish, en: t.common.english };

  return (
    <div className="flex-1 bg-background text-zinc-950">
      <aside className="fixed inset-y-0 left-0 hidden w-64 overflow-y-auto border-r border-zinc-200 bg-app-surface px-5 py-6 lg:flex lg:flex-col print:hidden">
        <BrandLogo href="/dashboard" />
        <div className="mt-5">
          <LanguageSwitcher locale={locale} labels={languageLabels} />
        </div>
        <nav aria-label={t.experience.navigation} className="mb-6 mt-8 space-y-1">
          {visibleNavItems.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
            >
              {t.nav[item.key]}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-zinc-200 pt-4">
          <p className="[overflow-wrap:anywhere] text-xs text-zinc-500">{email}</p>
          <form action={logoutAction} className="mt-3">
            <button className={buttonClass({ variant: "secondary", size: "full" })}>{t.nav.logout}</button>
          </form>
        </div>
      </aside>

      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-app-surface px-4 py-3 lg:hidden print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BrandLogo href="/dashboard" markClassName="h-7 w-7" textClassName="text-base" />
          <div className="flex min-w-0 items-center gap-2">
            <LanguageSwitcher locale={locale} labels={languageLabels} />
            <MobileNavigation
              items={visibleNavItems.map((item) => ({ href: item.href, label: t.nav[item.key] }))}
              menuLabel={t.experience.menu}
              closeLabel={t.experience.close}
              logoutLabel={t.nav.logout}
              logoutAction={logoutAction}
            />
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="min-w-0 workspace lg:pl-64 print:p-0">
        <div className="mx-auto max-w-6xl min-w-0 px-4 pb-4 pt-5 sm:px-6 sm:py-8 lg:px-8 print:max-w-none print:p-0">{children}</div>
      </main>
    </div>
  );
}
