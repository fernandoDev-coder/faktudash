import type { Metadata } from "next";
import { PublicHeader } from "@/components/public-header";
import { ContactForm } from "@/components/contact-form";
import { LegalFooter } from "@/components/legal-footer";
import { SocialShareButtons } from "@/components/social-share-buttons";
import { contactEmails, contactHref } from "@/lib/beta-config";
import { getDictionary, getLocale } from "@/lib/i18n";
import { getPublicShareUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Contacta con FaktuDash para consultas sobre la beta y la gestión de tu cuenta.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const copy = t.experience.contact;

  return (
    <>
      <PublicHeader locale={locale} />
      <main id="main-content" tabIndex={-1} className="wrap">
        <div className="grid gap-8 py-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:py-16">
          <div>
            <p className="eyeline">{copy.eyebrow}</p>
            <h1 className="mt-3 text-3xl font-semibold leading-tight sm:text-5xl">{copy.title}</h1>
            <p className="mt-4 max-w-lg leading-7 text-zinc-600">{copy.description}</p>
            <a href={contactHref(contactEmails.support)} className="mt-5 inline-block font-medium text-blue-700 hover:underline">
              {contactEmails.support}
            </a>
            <div className="mt-8">
              <SocialShareButtons label={copy.share} url={getPublicShareUrl("/contact")} title="FaktuDash" />
            </div>
          </div>

          <section className="sheet" aria-labelledby="contact-form-title">
            <h2 id="contact-form-title" className="text-xl font-semibold">{copy.formTitle}</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-600">{copy.formHelp}</p>
            <div className="mt-6">
              <ContactForm email={contactEmails.support} labels={copy.form} locale={locale} />
            </div>
          </section>
        </div>
      </main>
      <LegalFooter />
    </>
  );
}
