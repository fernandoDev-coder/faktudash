import Link from "next/link";
import { PublicHeader } from "@/components/public-header";
import { ContactForm } from "@/components/contact-form";
import { LegalFooter } from "@/components/legal-footer";
import { contactEmails } from "@/lib/beta-config";
import { isReason } from "@/lib/contact";
import { mailSettings } from "@/lib/contact-server";
import { getLocale } from "@/lib/i18n";
import { publicMetadata } from "@/lib/seo";

export const generateMetadata = () => publicMetadata("/contact");

export default async function ContactPage({ searchParams }: {
  searchParams: Promise<{ reason?: string; plan?: string }>;
}) {
  const locale = await getLocale();
  const es = locale === "es";
  const query = await searchParams;
  const reason = isReason(query.reason) ? query.reason : "general";
  const plan = query.plan === "starter" || query.plan === "pro" || query.plan === "premium" ? query.plan : "";
  const alternative = (reason === "privacy" ? contactEmails.privacy : reason === "support" ? contactEmails.support : "") || contactEmails.contact;
  const enabled = Boolean(mailSettings());

  return <>
    <PublicHeader locale={locale} />
    <main id="main-content" tabIndex={-1} className="wrap split">
      <div>
        <p className="eyeline">{es ? "Atención al usuario" : "Customer care"}</p>
        <h1 className="section-title mt-3">{reason === "access" ? es ? "Solicitar acceso" : "Request access" :
          es ? "Contacta con FaktuDash" : "Contact FaktuDash"}</h1>
        <p className="lead">{es ? "Usaremos tus datos para gestionar tu solicitud y responder por correo. Las invitaciones se revisan individualmente." :
          "We use your details to process your request and reply by email. We review invitation requests individually."}</p>
        <p className="max-w-prose leading-7">{es ? "Para pedir acceso, indica si necesitas preparar presupuestos, facturar cada mes o gestionar varios clientes. Para soporte, describe el paso que falla y el resultado que esperabas, sin incluir datos de clientes." :
          "For access requests, tell us if you need quotes, monthly invoicing or help managing multiple clients. For support, describe the step that failed and what you expected, without sharing client data."}</p>
        <Link className="text-link" href="/pricing">{es ? "Comparar planes de facturación" : "Compare invoicing plans"}</Link>
        <br /><Link className="text-link" href="/legal/privacidad">{es ? "Política de privacidad" : "Privacy policy"}</Link>
        <br /><Link className="text-link" href="/support">{es ? "Consultar la ayuda" : "Visit support"}</Link>
        {alternative && <p><a className="text-link break-all" href={"mailto:" + alternative}>{alternative}</a></p>}
      </div>
      <section className="sheet space-y-4">
        <h2 className="text-xl font-semibold">{es ? "Escríbenos" : "Write to us"}</h2>
        <p className="text-sm leading-6 text-zinc-600">
          {enabled && (es ? "Todos los campos son obligatorios. " : "All fields are required. ")}
          {es ? "No incluyas contraseñas, DNI, documentos fiscales ni información sensible." :
            "Do not include passwords, identity numbers, tax documents or sensitive information."}
        </p>
        {enabled ? <ContactForm es={es} reason={reason} plan={plan} /> :
          <p role="status">{es ? "El formulario no está disponible. " : "The form is unavailable. "}
            {alternative ? (es ? "Puedes escribir al correo indicado." : "Use the email address provided.") :
              (es ? "Si recibiste una invitación personal, responde a quien te la envió. Aún no hay un buzón público verificado." :
                "If you received a personal invitation, reply to the person who sent it. There is no verified public inbox yet.")}</p>}
      </section>
    </main>
    <LegalFooter />
  </>;
}
