import { LegalPage, LegalSection } from "@/components/legal-page";
import { contactEmails, contactHref } from "@/lib/beta-config";

const copy = {
  notice: {
    title: "Legal notice", email: contactEmails.legal,
    sections: [
      ["Service status", "FaktuDash is in beta before its commercial launch. Free access starts with registration and email confirmation. Pro and Premium early access can be requested by email."],
      ["Contact information", "FaktuDash is the trading name. The provider’s legal name, address, tax number and applicable registration details still need confirmation. Use the legal contact below."],
      ["Purpose", "This site presents FaktuDash and provides access, when enabled, to a web application for managing clients, invoices, quotes, expenses and business information."],
      ["Beta access", "No real charges are made during the beta. Pro and Premium are shown as product references and early access options, without an active commercial subscription."],
      ["Acceptable use", "Users must use FaktuDash lawfully, enter accurate information and refrain from creating fraudulent documents, impersonating others or violating their rights."],
      ["Intellectual property", "The FaktuDash brand, design, text, code, interface and visual assets belong to their owner or are used with permission. Copying, distribution or commercial use requires prior permission."],
      ["Responsibility", "FaktuDash supports administrative work. Users are responsible for reviewing their documents' tax, legal and accounting accuracy and fulfilling the obligations applicable to their activity."],
      ["Updates", "This notice may be updated before the commercial launch to reflect the final service structure, terms and required legal information."],
    ],
  },
  privacy: {
    title: "Privacy policy", email: contactEmails.privacy,
    sections: [
      ["Controller", "The provider manages account and beta access data. Its legal name and address still need confirmation. Use the privacy contact below for questions."],
      ["Data processed", "We may process account information, email, profile name, user-entered company and client details, invoices, quotes, expenses, plan information and technical records necessary for security, authentication and operation."],
      ["Purposes", "Data is used to manage beta access, provide invoicing features, apply plan limits, provide support, improve stability and maintain security."],
      ["User-entered data", "Users decide which client, document and business data to enter. They must have an appropriate legal basis and review documents before sending them or using them for tax purposes."],
      ["Providers", "Technical providers may include Supabase for authentication and databases, Vercel for hosting and deployment, and Stripe for payment preparation or testing where applicable. Real payments are disabled during the beta."],
      ["Optional analytics", "Only with consent, Google Analytics 4 measures visits and actions on public pages using browser identifiers and technical data. Google uses IP addresses to estimate location. We exclude form contents, query strings and private activity. Withdraw consent through Cookie settings without affecting earlier processing."],
      ["Retention", "Data is retained while an account is active, while needed for the beta, or where required for legal obligations, security, incident resolution or legal claims."],
      ["Rights", "Where applicable, you can request access, rectification, erasure, objection, restriction and portability through the privacy contact below."],
      ["Privacy review", "You can complain to the Spanish Data Protection Agency (AEPD). The lawful basis for each use, retention periods, data processing agreements and international transfers still need review. Use fictional data for testing."],
      ["Changes before launch", "This policy may be updated before commercial launch to reflect new features, providers, terms or additional legal information."],
    ],
  },
  terms: {
    title: "Terms and conditions", email: contactEmails.support,
    sections: [
      ["Private beta service", "FaktuDash manages clients, invoices, quotes, expenses, company information and usage plans through a web application. The service is in beta and may change before commercial launch."],
      ["Plans", "The Free plan has usage limits. Pro and Premium may be shown as references or early access options. They do not imply active paid subscriptions during the beta. A downgrade limits new operations and preserves existing documents."],
      ["Payments and cancellation", "Real payments are disabled during the beta. Stripe may remain configured for development or testing in preparation for a future commercial launch."],
      ["Acceptable use", "Users must use the application lawfully and review tax details, amounts, taxes and text in their documents."],
      ["Tax responsibility", "FaktuDash does not replace advice from an accountant, tax adviser or qualified professional. Users must check that their invoices, quotes, expenses, taxes and legal details meet the rules applicable to their activity."],
      ["Availability and changes", "The beta may contain errors, interruptions, feature changes or limit adjustments. We will try to inform affected users of relevant changes."],
      ["Data and security", "Users must protect their credentials and keep their account details up to date. Contact support below for assistance."],
    ],
  },
  cookies: {
    title: "Cookie policy", email: "",
    sections: [
      ["Cookie use", "FaktuDash uses necessary technical cookies for sign-in, security, basic preferences and application operation during the beta."],
      ["Technical cookies", "These may include Supabase authentication cookies, necessary session cookies and faktudash_locale to remember the selected language. A remembered session lasts up to 30 days; without this option it uses session cookies. Cookie lifetimes apply per write. faktudash_locale lasts one year. faktudash-remember-session lasts a session or one year if selected. The technical marker faktudash-cookie-v2 for older sessions lasts 30 days."],
      ["Local storage", "The selected theme (faktudash-theme) and optional local drafts for contact, clients, quotes and invoices stay in your browser until discarded or cleared. Drafts may contain personal data. Avoid saving them on shared devices. Password and file inputs are excluded."],
      ["Analytics and marketing", "Google Analytics loads only if you accept analytics cookies. Google uses _ga and _ga_<ID> to distinguish browsers and sessions on public pages. Expiry is set to 180 days without automatic renewal. Your choice is saved in local storage under faktudash-consent-v1 for 180 days. Withdraw permission through Cookie settings in the footer. No ads or remarketing."],
      ["Stripe", "Stripe may use its own cookies or similar technology if payments or external checkout pages are enabled in future. Real payments are disabled during the beta."],
      ["Management", "You can delete or block cookies and site storage in your browser settings. Blocking technical cookies may prevent parts of the application from working."],
    ],
  },
};

export function EnglishLegalPage({ kind }: { kind: keyof typeof copy }) {
  const page = copy[kind];
  return <LegalPage title={page.title} updatedAt={kind === "cookies" || kind === "privacy" ? "29 December 2026" : "28 December 2026"}>
    {page.sections.map(([title, text]) => <LegalSection key={title} title={title}><p>{text}</p></LegalSection>)}
    {page.email ? <LegalSection title="Contact"><a href={contactHref(page.email)}>{page.email}</a></LegalSection> : null}
  </LegalPage>;
}
