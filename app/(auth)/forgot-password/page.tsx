import Link from "next/link";
import { requestPasswordResetAction } from "@/app/actions/auth";
import { BrandLogo } from "@/components/brand-logo";
import { FormButton } from "@/components/form-button";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LegalFooter } from "@/components/legal-footer";
import { Message } from "@/components/message";
import { getDictionary, getLocale } from "@/lib/i18n";

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ message?: string; email?: string }>;
}) {
  const { message, email } = await searchParams;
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
          <h1 className="text-2xl font-semibold text-zinc-950">{t.auth.forgotPasswordTitle}</h1>
          <p className="mt-2 text-sm text-zinc-600">{t.auth.forgotPasswordDescription}</p>
          <Message text={message} />
          <form action={requestPasswordResetAction} autoComplete="on" className="mt-6 space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-zinc-800">{t.auth.email}</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                defaultValue={email}
                className="field-control"
              />
            </label>
            <FormButton className="w-full" pendingText={t.auth.sendingRecovery}>
              {t.auth.sendRecovery}
            </FormButton>
          </form>
          <p className="mt-5 text-center text-sm text-zinc-600">
            <Link href="/login" className="font-medium text-slate-900 hover:underline">
              {t.auth.backToLogin}
            </Link>
          </p>
        </div>
      </section>
      <LegalFooter />
    </main>
  );
}
