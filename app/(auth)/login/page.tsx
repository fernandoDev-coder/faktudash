import Link from "next/link";
import { loginAction, resendVerificationAction } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand-logo";
import { buttonClass } from "@/components/button-styles";
import { FormButton } from "@/components/form-button";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LegalFooter } from "@/components/legal-footer";
import { Message } from "@/components/message";
import { PasswordField } from "@/components/password-field";
import { RememberSessionField } from "@/components/remember-session-field";
import { getDictionary, getLocale } from "@/lib/i18n";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  const { message } = await searchParams;
  const locale = await getLocale();
  const t = getDictionary(locale);
  const languageLabels = { language: t.common.language, es: t.common.spanish, en: t.common.english };

  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-screen flex-col bg-background">
      <section className="flex flex-1 items-center justify-center px-4 py-6 sm:py-10">
        <div className="sheet w-full max-w-md">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <BrandLogo href="/" />
            <LanguageSwitcher locale={locale} labels={languageLabels} />
          </div>
          <h1 className="text-2xl font-semibold text-zinc-950">{t.auth.loginTitle}</h1>
          <p className="mt-2 text-sm text-zinc-600">{t.auth.loginDescription}</p>
          <Message text={message} />
          <form action={loginAction} autoComplete="on" className="mt-6 space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-zinc-800">{t.auth.email}</span>
              <input
                name="email"
                type="email"
                autoComplete="username"
                required
                className="field-control"
              />
            </label>
            <PasswordField
              label={t.auth.password}
              autoComplete="current-password"
              showLabel={t.auth.showPassword}
              hideLabel={t.auth.hidePassword}
            />
            <div className="text-right">
              <Link href="/forgot-password" className="text-sm font-medium text-slate-900 hover:underline">
                {t.auth.forgotPassword}
              </Link>
            </div>
            <RememberSessionField title={t.auth.rememberTitle} description={t.auth.rememberDescription} />
            <FormButton className="w-full">{t.auth.enter}</FormButton>
          </form>
          <Link href="/demo" className={buttonClass({ variant: "secondary", size: "full", className: "mt-3" })}>
            {locale === "es" ? "Ver demo sin iniciar sesión" : "View demo without signing in"}
          </Link>
          <details className="mt-6 border-t border-zinc-200 pt-2">
            <summary className="py-3 text-sm font-medium text-app-accent">{t.auth.noVerification}</summary>
            <p className="mt-1 text-sm text-zinc-600">{t.auth.resendText}</p>
            <form action={resendVerificationAction} className="mt-4 space-y-3">
              <label className="block">
                <span className="text-sm font-medium text-zinc-800">{t.auth.email}</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="field-control"
                />
              </label>
              <FormButton className="w-full" variant="secondary" pendingText={t.auth.resending}>
                {t.auth.resend}
              </FormButton>
            </form>
          </details>
          <p className="mt-5 text-center text-sm text-zinc-600">
            {t.auth.noAccount}{" "}
            <Link href="/register" className="font-medium text-slate-900 hover:underline">
              {t.auth.signUp}
            </Link>
          </p>
          <p className="mt-3 text-center text-sm text-zinc-600">
            <Link href="/pricing" className="font-medium text-slate-900 hover:underline">
              {t.auth.viewPricing}
            </Link>
          </p>
        </div>
      </section>
      <LegalFooter />
    </main>
  );
}
