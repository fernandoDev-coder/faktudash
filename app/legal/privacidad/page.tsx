import { LegalOwner } from "@/components/legal-owner";
import { legalRobots } from "@/lib/legal-indexing";
import type { Metadata } from "next";
import { EnglishLegalPage } from "@/components/english-legal-page";
import { getLocale } from "@/lib/i18n";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { contactEmails, contactHref } from "@/lib/beta-config";

export const metadata: Metadata = {
  robots: legalRobots("/legal/privacidad"),
  title: "Política de privacidad",
  description: "Información sobre el tratamiento de datos en FaktuDash.",
  alternates: { canonical: "/legal/privacidad" },
};

export default async function PrivacyPage() {
  if (await getLocale() === "en") return <EnglishLegalPage kind="privacy" />;
  return (
    <LegalPage title="Política de privacidad" updatedAt="29 de diciembre de 2026">
      <LegalOwner es privacy={true} />
      <LegalSection title="Datos y finalidades">
        <p>Se utilizan correo, perfil, preferencias, estado del plan y registros técnicos para gestionar el acceso, aplicar límites, atender consultas y mantener la seguridad. Si usas el formulario de contacto, tú decides si envías el mensaje desde tu aplicación de correo.</p>
      </LegalSection>
      <LegalSection title="Datos de tu actividad">
        <p>Puedes introducir información de empresa, clientes, presupuestos, facturas y gastos. Usa datos ficticios durante las pruebas. Antes de tratar datos reales por tu cuenta, se deberán determinar las responsabilidades de cada parte y formalizar el acuerdo de encargo cuando proceda.</p>
      </LegalSection>
      <LegalSection title="Proveedores">
        <p>Supabase interviene en la autenticación, base de datos y almacenamiento. Vercel aloja la aplicación. Los pagos reales mediante Stripe están desactivados en la beta.</p>
      </LegalSection>
      <LegalSection title="Analítica opcional">
        <p>Si se habilita y solo si aceptas, usaremos Google Analytics 4 para conocer las visitas a la portada, precios y contacto y las acciones sobre los planes. La base jurídica es tu consentimiento (art. 6.1.a del RGPD). Rechazar no limita el servicio.</p>
        <p>La medición no es anónima. Google procesa identificadores del navegador, datos técnicos y la IP para estimar la ubicación. No enviamos campos de formularios, parámetros de URL, datos de facturación ni actividad privada. No usamos Google Signals ni personalización de anuncios.</p>
        <p>El periodo configurado para datos de usuarios y eventos es de dos meses, sin reinicio por nueva actividad. Los informes agregados pueden conservarse más tiempo. Puedes retirar tu permiso desde Configurar cookies al pie sin afectar al tratamiento anterior.</p>
        <p>Consulta la <a href="/legal/cookies">política de cookies</a> y cómo <a href="https://policies.google.com/technologies/partner-sites?hl=es" rel="noreferrer">Google usa los datos de sitios asociados</a>.</p>
      </LegalSection>
      <LegalSection title="Conservación y revisión">
        <p>El tratamiento se vincula a la gestión de la cuenta, las solicitudes de soporte y las obligaciones aplicables. Faltan por concretar los plazos, las bases jurídicas de cada uso, los acuerdos de encargo y las posibles transferencias internacionales.</p>
      </LegalSection>
      <LegalSection title="Derechos">
        <p>Puedes solicitar acceso, rectificación, supresión, limitación, oposición y portabilidad cuando proceda. Puedes presentar una reclamación ante la Agencia Española de Protección de Datos.</p>
      </LegalSection>
      <LegalSection title="Contacto">
        <a href={contactHref(contactEmails.privacy)}>{contactEmails.privacy || "Contacto"}</a>
      </LegalSection>
    </LegalPage>
  );
}
