import { legalRobots } from "@/lib/legal-indexing";
import type { Metadata } from "next";
import { EnglishLegalPage } from "@/components/english-legal-page";
import { getLocale } from "@/lib/i18n";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { contactEmails, contactHref } from "@/lib/beta-config";

export const metadata: Metadata = {
  robots: legalRobots("/legal/terminos"),
  title: "Términos de uso",
  description: "Condiciones de uso de FaktuDash durante su fase beta.",
  alternates: { canonical: "/legal/terminos" },
};

export default async function TermsPage() {
  if (await getLocale() === "en") return <EnglishLegalPage kind="terms" />;
  return (
    <LegalPage title="Términos y condiciones" updatedAt="29 de diciembre de 2026">
      <LegalSection title="Beta privada">
        <p>Una persona física ofrece esta beta gratuita de FaktuDash. Permite evaluar cómo gestionar clientes, facturas, presupuestos, gastos y datos de empresa. La beta puede experimentar cambios, errores e interrupciones. Guarda copias de los documentos importantes.</p>
      </LegalSection>
      <LegalSection title="Planes y límites">
        <p>Cada plan tiene las capacidades indicadas en Precios. Las facturas y presupuestos consumen la cuota de documentos. Al bajar de plan se conservan los documentos existentes y pueden limitarse nuevas operaciones.</p>
      </LegalSection>
      <LegalSection title="Pagos y cancelación">
        <p>Los precios son orientativos. Los pagos están desactivados. La beta no se renueva ni se convierte automáticamente en una suscripción de pago. Antes de una posible comercialización se revisarán los requisitos legales y se comunicarán las condiciones y precios. Cualquier contratación requerirá tu aceptación expresa. Puedes dejar la beta y pedir el cierre de tu cuenta a soporte.</p>
      </LegalSection>
      <LegalSection title="Responsabilidad de uso">
        <p>Protege tus credenciales y utiliza datos ficticios para las pruebas. No uses documentos de evaluación con fines fiscales. Consulta a un profesional si tienes dudas sobre las obligaciones aplicables a tu actividad.</p>
      </LegalSection>
      <LegalSection title="Contacto">
        <a href={contactHref(contactEmails.support)}>{contactEmails.support || "Contacto"}</a>
      </LegalSection>
    </LegalPage>
  );
}
