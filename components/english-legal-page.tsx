import { LegalOwner } from "./legal-owner";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { contactEmails, contactHref } from "@/lib/beta-config";

const copy = {
  notice: {
    title: "Legal notice", email: contactEmails.legal,
    sections: [
      ["Service status", "FaktuDash is in beta before its commercial launch. Free access starts with registration and email confirmation. Pro and Premium early access can be requested by email."],
      ["Purpose", "This site presents FaktuDash and provides access, when enabled, to a web application for managing clients, invoices, quotes, expenses and business information."],
      ["Beta access", "No real charges are made during the beta. Pro and Premium are shown as product references and early access options, without an active commercial subscription."],
      ["Acceptable use", "Users must use FaktuDash lawfully, use fictional test records and refrain from creating fraudulent documents, impersonating others or violating their rights."],
      ["Intellectual property", "The FaktuDash brand, design, text, code, interface and visual assets belong to their owner or are used with permission. Copying, distribution or commercial use requires prior permission."],
      ["Responsibility", "FaktuDash supports administrative work. Users are responsible for reviewing their documents' tax, legal and accounting accuracy and fulfilling the obligations applicable to their activity."],
      ["Updates", "This notice may be updated before the commercial launch to reflect the final service structure, terms and required legal information."],
    ],
  },
  privacy: {
    title: "Privacy policy", email: contactEmails.privacy,
    sections: [
      ["Data processed", "We may process account information, email, profile name, user-entered company and client details, invoices, quotes, expenses, plan information and technical records necessary for security, authentication and operation."],
      ["Purposes", "Data is used to manage beta access, provide invoicing features, apply plan limits, provide support, improve stability and maintain security."],
      ["User-entered data", "Use fictional data for testing. Roles must be determined and a processing agreement signed where applicable before real data is processed on your behalf."],
      ["Providers", "Technical providers may include Supabase for authentication and databases, Vercel for hosting and deployment, and Stripe for payment preparation or testing where applicable. Real payments are disabled during the beta."],
      ["Optional analytics", "If enabled, with your consent (GDPR Article 6(1)(a)), Google Analytics 4 measures visits to the home, pricing and contact pages and interactions with plans. Refusing has no impact on the service. Measurement is not anonymous. Google processes technical data, browser identifiers and IP addresses for approximate location. We exclude form contents, URL parameters, billing data and private activity. Google Signals and ads personalisation are off. User and event retention is set to two months without resetting on new activity. Aggregate reports may be kept longer. Withdraw consent through Cookie settings in the footer without affecting earlier processing."],
      ["Retention", "Data is retained while an account is active, while needed for the beta, or where required for legal obligations, security, incident resolution or legal claims."],
      ["Rights", "Where applicable, you can request access, rectification, erasure, objection, restriction and portability through the privacy contact below."],
      ["Privacy review", "You can complain to the Spanish Data Protection Agency (AEPD). The lawful basis for each use, retention periods, data processing agreements and international transfers still need review. Use fictional data for testing."],
      ["Changes before launch", "This policy may be updated before commercial launch to reflect new features, providers, terms or additional legal information."],
    ],
  },
  terms: {
    title: "Terms and conditions", email: contactEmails.support,
    sections: [
      ["Private beta service", "An individual offers this free beta to evaluate managing clients, invoices, quotes, expenses, company information and usage plans through a web application. The service is in beta and may change before commercial launch."],
      ["Plans", "The Free plan has usage limits. Pro and Premium may be shown as references or early access options. They do not imply active paid subscriptions during the beta. A downgrade limits new operations and preserves existing documents."],
      ["Payments and cancellation", "Payments are disabled. Prices are indicative. No automatic renewal or conversion to paid access. Any commercial offer will require prior legal review, disclosure of terms and prices and your express acceptance. You may leave the beta and request account closure through support."],
      ["Acceptable use", "Use fictional data in tests and do not use evaluation documents for tax compliance."],
      ["Tax responsibility", "FaktuDash does not replace advice from an accountant, tax adviser or qualified professional. Users must check that their invoices, quotes, expenses, taxes and legal details meet the rules applicable to their activity."],
      ["Availability and changes", "The beta may contain errors, interruptions, feature changes or limit adjustments. We will try to inform affected users of relevant changes."],
      ["Data and security", "Users must protect their credentials and keep their account details up to date. Contact support below for assistance."],
    ],
  },
  cookies: {
    title: "Cookie policy", email: contactEmails.privacy,
    sections: [
      ["Cookie use", "FaktuDash uses necessary technical cookies for sign-in, security, basic preferences and application operation during the beta."],
      ["Technical cookies", "The individual running FaktuDash manages cookies for this free beta. These may include Supabase authentication cookies, necessary session cookies and faktudash_locale to remember the selected language. A remembered session lasts up to 30 days; without this option it uses session cookies. Cookie lifetimes apply per write. faktudash_locale lasts one year. faktudash-remember-session lasts a session or one year if selected. The technical marker faktudash-cookie-v2 for older sessions lasts 30 days."],
      ["Local storage", "The selected theme (faktudash-theme) and optional local drafts for contact, clients, quotes and invoices stay in your browser until discarded or cleared. Drafts may contain personal data. Avoid saving them on shared devices. Password and file inputs are excluded."],
      ["Analytics and marketing", "Google Analytics loads only if enabled and you accept analytics cookies. Refusal does not limit access. Google uses _ga and _ga_<ID> to distinguish browsers and sessions on the home, pricing and contact pages. Expiry is set to 180 days without automatic renewal. Your choice is saved in local storage under faktudash-consent-v2 for 180 days, with the time and notice version. This is separate from the two-month retention setting for user and event data. Withdraw permission through Cookie settings in the footer. No ads or remarketing."],
      ["Stripe", "Stripe may use its own cookies or similar technology if payments or external checkout pages are enabled in future. Real payments are disabled during the beta."],
      ["Management", "You can delete or block cookies and site storage in your browser settings. Blocking technical cookies may prevent parts of the application from working."],
    ],
  },
};

export function EnglishLegalPage({ kind }: { kind: keyof typeof copy }) {
  const page = copy[kind];
  return <LegalPage title={page.title} updatedAt="29 December 2026">
    {(kind === "notice" || kind === "privacy") && <LegalOwner es={false} privacy={kind === "privacy"} />}
    {page.sections.map(([title, text]) => <LegalSection key={title} title={title}><p>{text}</p></LegalSection>)}
    {kind === "privacy" && <p><a href="/legal/cookies">Cookie policy</a> · <a href="https://policies.google.com/technologies/partner-sites?hl=en" rel="noreferrer">How Google uses partner site data</a></p>}
    <LegalSection title="Contact"><a href={contactHref(page.email)}>{page.email || "Contact"}</a>
      {kind === "notice" && contactEmails.contact && <p>General enquiries · <a href={contactHref(contactEmails.contact)}>{contactEmails.contact}</a></p>}
    </LegalSection>
  </LegalPage>;
}
