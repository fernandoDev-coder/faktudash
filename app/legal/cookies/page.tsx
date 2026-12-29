import { contactEmails, contactHref } from "@/lib/beta-config";
import { legalRobots } from "@/lib/legal-indexing";
import type { Metadata } from "next";
import { EnglishLegalPage } from "@/components/english-legal-page";
import { getLocale } from "@/lib/i18n";
import { LegalPage, LegalSection } from "@/components/legal-page";

export const metadata: Metadata = {
  robots: legalRobots("/legal/cookies"),
  title: "Política de cookies",
  description: "Información sobre las cookies técnicas y la medición opcional utilizadas por FaktuDash.",
  alternates: { canonical: "/legal/cookies" },
};

export default async function CookiesPage() {
  if (await getLocale() === "en") return <EnglishLegalPage kind="cookies" />;
  return (
    <LegalPage title="Política de cookies" updatedAt="29 de diciembre de 2026">
      <LegalSection title="Sesión y seguridad">
        <p>La persona física titular de FaktuDash gestiona el uso de cookies en la beta gratuita. Las cookies técnicas de Supabase permiten identificar tu sesión y completar el acceso. Son de sesión salvo que elijas recordarla, en cuyo caso su duración máxima por escritura es de 30 días. La cookie faktudash-remember-session conserva tu elección durante la sesión o un año si activas esa opción. El indicador técnico faktudash-cookie-v2 facilita la actualización de sesiones antiguas y dura 30 días.</p>
      </LegalSection>
      <LegalSection title="Idioma y tema">
        <p>Al elegir idioma, faktudash_locale lo recuerda durante un año. El tema elegido se guarda en el almacenamiento local con la clave faktudash-theme hasta que lo cambies o borres los datos del sitio.</p>
      </LegalSection>
      <LegalSection title="Borradores locales">
        <p>Puedes activar una copia automática de formularios de contacto, clientes, facturas y presupuestos. Puede incluir datos personales. Evita usarla en dispositivos compartidos. Se excluyen los campos de contraseña y archivos. La copia permanece en el navegador hasta que la descartes o borres los datos del sitio, incluso después de enviar el formulario.</p>
      </LegalSection>
      <LegalSection title="Analítica, publicidad y pagos">
        <p>FaktuDash no utiliza cookies de análisis sin tu consentimiento. Sin aceptación no se carga Google Analytics. Si se habilita la medición y aceptas, Google utiliza _ga y _ga_&lt;ID&gt; para distinguir navegadores y sesiones en portada, precios y contacto. Rechazar la medición no limita el acceso. Configuramos su duración en 180 días sin renovación automática. No utilizamos cookies de publicidad ni remarketing. Consulta el tratamiento de datos en la <a href="/legal/privacidad">política de privacidad</a>. Los pagos están desactivados. Si se habilita el pago externo, será necesario revisar las tecnologías de Stripe antes de su uso.</p>
      </LegalSection>
      <LegalSection title="Cómo cambiar tus preferencias">
        <p>Guardamos tu decisión en el almacenamiento local faktudash-consent-v2 durante 180 días, con su fecha y la versión de la información mostrada. Este plazo es independiente de los dos meses configurados para datos de usuarios y eventos en Analytics. Puedes rechazar o retirar el permiso desde Configurar cookies al pie de página. Puedes elegir otro idioma o tema, descartar los borradores desde cada formulario y borrar cookies o almacenamiento desde los ajustes del navegador. Bloquear las cookies técnicas puede impedir el acceso a tu cuenta.</p>
      </LegalSection>
      <LegalSection title="Contacto">
        <a href={contactHref(contactEmails.privacy)}>{contactEmails.privacy || "Contacto"}</a>
      </LegalSection>
    </LegalPage>
  );
}
