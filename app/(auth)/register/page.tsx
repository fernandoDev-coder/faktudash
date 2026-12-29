import { MIN_PASSWORD_LENGTH } from "@/lib/password";
import { betaAccessHref, isBetaMode } from "@/lib/beta-config";
import { redirect } from "next/navigation";
import Link from "next/link";
import { RegisterForm } from "@/components/register-form";
import { BrandLogo } from "@/components/brand-logo";
import { FormButton } from "@/components/form-button";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LegalFooter } from "@/components/legal-footer";
import { Message } from "@/components/message";
import { PasswordField } from "@/components/password-field";
import { RememberSessionField } from "@/components/remember-session-field";
import { getDictionary, getLocale } from "@/lib/i18n";

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string }>;
}) {
  if (isBetaMode()) redirect(betaAccessHref);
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
          <h1 className="text-2xl font-semibold text-zinc-950">{t.auth.registerTitle}</h1>
          <p className="mt-2 text-sm text-zinc-600">{t.auth.registerDescription}</p>
          <Message text={message} />
          <RegisterForm emailLabel={t.auth.email} locale={locale}>
            <div className="space-y-2">
              <PasswordField
                label={t.auth.password}
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                showLabel={t.auth.showPassword}
                hideLabel={t.auth.hidePassword}
              />
              <div className="text-sm leading-6 text-zinc-700">
                <p className="font-medium text-zinc-800">{t.auth.passwordHelp}</p>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  <li>{t.auth.passwordRuleLength}</li>
                  <li>{t.auth.passwordRuleUppercase}</li>
                  <li>{t.auth.passwordRuleSymbol}</li>
                </ul>
              </div>
            </div>
            <PasswordField
              label={t.auth.confirmPassword}
              name="password_confirm"
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
              showLabel={t.auth.showPassword}
              hideLabel={t.auth.hidePassword}
            />
            <RememberSessionField title={t.auth.rememberTitle} description={t.auth.rememberDescription} />
            <FormButton className="w-full">{t.common.register}</FormButton>
          </RegisterForm>
          <p className="mt-5 text-center text-sm text-zinc-600">
            {t.auth.alreadyAccount}{" "}
            <Link href="/login" className="font-medium text-slate-900 hover:underline">
              {t.auth.signIn}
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
