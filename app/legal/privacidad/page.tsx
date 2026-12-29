import type { Metadata } from "next";
import { EnglishLegalPage } from "@/components/english-legal-page";
import { getLocale } from "@/lib/i18n";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { contactEmails, contactHref } from "@/lib/beta-config";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Información sobre el tratamiento de datos en FaktuDash.",
  alternates: { canonical: "/legal/privacidad" },
};

export default async function PrivacyPage() {
  if (await getLocale() === "en") return <EnglishLegalPage kind="privacy" />;
  return (
    <LegalPage title="Política de privacidad" updatedAt="29 de diciembre de 2026">
      <LegalSection title="Responsable">
        <p>El titular del servicio gestiona los datos de cuenta y acceso a la beta. Falta confirmar su identidad y domicilio. Para ejercer tus derechos utiliza el correo de privacidad indicado al final.</p>
      </LegalSection>
      <LegalSection title="Datos y finalidades">
        <p>Se utilizan correo, perfil, preferencias, estado del plan y registros técnicos para gestionar el acceso, aplicar límites, atender consultas y mantener la seguridad. Si usas el formulario de contacto, tú decides si envías el mensaje desde tu aplicación de correo.</p>
      </LegalSection>
      <LegalSection title="Datos de tu actividad">
        <p>Puedes introducir información de empresa, clientes, presupuestos, facturas y gastos. Debes contar con una base válida para tratar los datos de tus clientes. Usa datos ficticios durante las pruebas.</p>
      </LegalSection>
      <LegalSection title="Proveedores">
        <p>Supabase interviene en la autenticación, base de datos y almacenamiento. Vercel aloja la aplicación. Los pagos reales mediante Stripe están desactivados en la beta.</p>
      </LegalSection>
      <LegalSection title="Analítica opcional">
        <p>Solo si aceptas, Google Analytics 4 mide visitas y acciones públicas mediante identificadores del navegador y datos técnicos. Google procesa la IP para estimar la ubicación. No enviamos datos de formularios, direcciones completas con parámetros ni actividad privada. Puedes retirar tu consentimiento en Configurar cookies sin afectar a tratamientos anteriores.</p>
      </LegalSection>
      <LegalSection title="Conservación y revisión">
        <p>El tratamiento se vincula a la gestión de la cuenta, las solicitudes de soporte y las obligaciones aplicables. Faltan por concretar los plazos, las bases jurídicas de cada uso, los acuerdos de encargo y las posibles transferencias internacionales.</p>
      </LegalSection>
      <LegalSection title="Derechos">
        <p>Puedes solicitar acceso, rectificación, supresión, limitación, oposición y portabilidad cuando proceda. Puedes presentar una reclamación ante la Agencia Española de Protección de Datos.</p>
      </LegalSection>
      <LegalSection title="Contacto">
        <a href={contactHref(contactEmails.privacy)}>{contactEmails.privacy}</a>
      </LegalSection>
    </LegalPage>
  );
}
