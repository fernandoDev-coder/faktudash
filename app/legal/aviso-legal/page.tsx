import { LegalOwner } from "@/components/legal-owner";
import { legalRobots } from "@/lib/legal-indexing";
import type { Metadata } from "next";
import { EnglishLegalPage } from "@/components/english-legal-page";
import { getLocale } from "@/lib/i18n";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { contactEmails, contactHref } from "@/lib/beta-config";

export const metadata: Metadata = {
  robots: legalRobots("/legal/aviso-legal"),
  title: "Aviso legal",
  description: "Información sobre el servicio FaktuDash y sus vías de contacto.",
  alternates: { canonical: "/legal/aviso-legal" },
};

export default async function LegalNoticePage() {
  if (await getLocale() === "en") return <EnglishLegalPage kind="notice" />;
  return (
    <LegalPage title="Aviso legal" updatedAt="29 de diciembre de 2026">
      <LegalOwner es privacy={false} />
      <LegalSection title="Objeto y acceso">
        <p>La aplicación permite organizar clientes, facturas, presupuestos, gastos y datos de empresa. El acceso gratuito requiere registro y confirmación del correo. Durante la beta privada puedes solicitar acceso anticipado a Pro o Premium sin contratar una suscripción.</p>
      </LegalSection>
      <LegalSection title="Uso permitido">
        <p>Utiliza información lícita y respeta los derechos de terceros. Se prohíbe suplantar identidades, crear documentos fraudulentos o intervenir en cuentas ajenas.</p>
      </LegalSection>
      <LegalSection title="Propiedad intelectual">
        <p>El acceso al servicio no transfiere los derechos sobre su marca, diseño o código. La reproducción y distribución quedan sujetas a la autorización de los titulares y a las excepciones legales.</p>
      </LegalSection>
      <LegalSection title="Documentación fiscal">
        <p>Utiliza datos ficticios durante las pruebas. Los documentos de evaluación no deben emplearse para cumplir obligaciones fiscales. FaktuDash es una herramienta de gestión y carece de funciones de asesoramiento fiscal.</p>
      </LegalSection>
      <LegalSection title="Contacto">
        <a href={contactHref(contactEmails.legal)}>{contactEmails.legal || "Contacto"}</a>
        {contactEmails.contact && <p>Consultas generales · <a href={contactHref(contactEmails.contact)}>{contactEmails.contact}</a></p>}
      </LegalSection>
    </LegalPage>
  );
}
