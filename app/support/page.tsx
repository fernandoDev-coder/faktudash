import Link from "next/link";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { buttonClass } from "@/components/button-styles";
import { getDictionary, getLocale } from "@/lib/i18n";
import { publicMetadata } from "@/lib/seo";

export const generateMetadata = () => publicMetadata("/support");

export default async function SupportPage() {
  const locale = await getLocale();
  const es = locale === "es";
  const { home } = getDictionary(locale);
  const topics = es ? [
    ["access", "Acceso a tu cuenta", "Solicita una invitación desde Contacto. Si ya tienes cuenta, inicia sesión con tu correo. ¿Has perdido tu segundo factor? Contacta con soporte para verificar tu identidad."],
    ["drafts", "De presupuesto a factura", "En Clientes, guarda los datos y el servicio habitual. Crea un presupuesto y revisa cantidades e IVA. Prepara la factura como borrador y comprueba su numeración antes de emitirla. Utiliza datos ficticios."],
    ["monthly", "Cómo preparar el mes con Premium", "En Facturas, abre la creación mensual, elige el periodo y selecciona los clientes. Comprueba los avisos de duplicados y genera el lote. Revisa cada borrador y sus extras por separado. La emisión es manual."],
  ] : [
    ["access", "Account access", "Request an invitation through Contact. If you have an account, sign in with your email. Lost your second factor? Contact support to verify your identity."],
    ["drafts", "From quote to invoice", "Save the details and usual service under Clients. Create a quote and check quantities and VAT. Draft the invoice and check its number before issuing. Use fictional data."],
    ["monthly", "Prepare a month with Premium", "Under Invoices, open monthly creation, select the period and clients. Check duplicate warnings and create the batch. Review individual drafts and extras. Issue each invoice manually."],
  ];

  return <>
    <PublicHeader locale={locale} />
    <main id="main-content" tabIndex={-1} className="wrap split">
      <div>
        <h1 className="section-title">{es ? "Centro de ayuda" : "Help centre"}</h1>
        <p className="lead">{es ? "Acceso, documentos y facturación mensual." : "Access, documents and monthly invoicing."}</p>
        <Link href="/contact?reason=support" className={buttonClass()}>{es ? "Contactar con soporte" : "Contact support"}</Link>
        <br /><Link className="text-link" href="/forgot-password">{es ? "Recuperar contraseña" : "Reset password"}</Link>
      </div>
      <div className="space-y-8">
        {topics.map(([id, title, detail]) => <section id={id} key={id}>
          <h2 className="text-xl font-semibold">{title}</h2><p className="mt-2 leading-7 text-zinc-600">{detail}</p>
        </section>)}
        <section className="faq">
          <h2 className="mb-4 text-xl font-semibold">{home.faqTitle}</h2>
          {home.faqs.map(({ question, answer }) => <details key={question}>
            <summary>{question}</summary><p className="pb-5 leading-7 text-zinc-600">{answer}</p>
          </details>)}
        </section>
      </div>
    </main>
    <LegalFooter />
  </>;
}
