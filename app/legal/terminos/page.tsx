import type { Metadata } from "next";
import { EnglishLegalPage } from "@/components/english-legal-page";
import { getLocale } from "@/lib/i18n";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { contactEmails, contactHref } from "@/lib/beta-config";

export const metadata: Metadata = {
  title: "Términos de uso",
  description: "Condiciones de uso de FaktuDash durante su fase beta.",
  alternates: { canonical: "/legal/terminos" },
};

export default async function TermsPage() {
  if (await getLocale() === "en") return <EnglishLegalPage kind="terms" />;
  return (
    <LegalPage title="Términos y condiciones" updatedAt="28 de diciembre de 2026">
      <LegalSection title="Beta privada">
        <p>FaktuDash permite gestionar clientes, facturas, presupuestos, gastos y datos de empresa. La beta puede experimentar cambios, errores e interrupciones. Guarda copias de los documentos importantes.</p>
      </LegalSection>
      <LegalSection title="Planes y límites">
        <p>Cada plan tiene las capacidades indicadas en Precios. Las facturas y presupuestos consumen la cuota de documentos. Al bajar de plan se conservan los documentos existentes y pueden limitarse nuevas operaciones.</p>
      </LegalSection>
      <LegalSection title="Pagos y cancelación">
        <p>Los precios son una propuesta comercial. Solicitar acceso en la beta no genera un cargo ni activa una suscripción de pago. Contacta con soporte para gestionar tu acceso.</p>
      </LegalSection>
      <LegalSection title="Responsabilidad de uso">
        <p>Protege tus credenciales y utiliza datos que estés autorizado a tratar. Verifica los datos fiscales, la numeración, impuestos e importes antes de emitir un documento. Consulta a un profesional si tienes dudas sobre las obligaciones aplicables a tu actividad.</p>
      </LegalSection>
      <LegalSection title="Contacto">
        <a href={contactHref(contactEmails.support)}>{contactEmails.support}</a>
      </LegalSection>
    </LegalPage>
  );
}
