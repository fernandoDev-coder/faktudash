import "server-only";
export { approvedOwner as publicOwner } from "./analytics-config";

type DocumentCopy = {
  title: [string, string];
  sections: [headingEs: string, headingEn: string, textEs: string, textEn: string][];
};

export const documents = {
  "aviso-legal": {
    title: ["Aviso legal", "Legal notice"],
    sections: [
      ["Objeto del servicio", "Purpose",
        "FaktuDash es un proyecto personal gestionado por una persona física. FaktuDash es el nombre del proyecto y no existe una sociedad constituida. La beta es gratuita y el proyecto no genera ingresos. En www.faktudash.com puedes evaluar la gestión de clientes, presupuestos, facturas y gastos. Los precios previstos son orientativos. Solicitar acceso no supone contratar una suscripción.",
        "FaktuDash is a personal project run by an individual. FaktuDash is the project name. No company has been incorporated. The beta is free and the project earns no income. At www.faktudash.com you can evaluate managing clients, quotes, invoices and expenses. Prices are indicative. Requesting access does not start a subscription."],
      ["Uso y propiedad intelectual", "Use and intellectual property",
        "La autorización de uso se limita a la evaluación del servicio. Conservas tus derechos sobre los datos aportados. El diseño, el código y la marca pertenecen a sus respectivos titulares. Respeta las licencias y las excepciones legales. No suplantes a terceros ni accedas a cuentas ajenas.",
        "Access is granted to evaluate the service. You retain your rights to submitted data. Design, code and brand rights remain with their respective owners. Respect licences and statutory exceptions. Do not impersonate others or access their accounts."],
      ["Responsabilidad", "Responsibility",
        "La herramienta no presta asesoramiento fiscal. Los enlaces a proveedores y autoridades llevan a sitios con condiciones propias. Comunica incidencias y reclamaciones por el canal de contacto. Se respetan los derechos y responsabilidades irrenunciables previstos por la ley.",
        "The tool does not provide tax advice. Links to providers and regulators lead to sites with their own terms. Report issues and complaints through the contact channel. Mandatory statutory rights and liabilities remain in force."],
    ],
  },
  privacidad: {
    title: ["Política de privacidad", "Privacy policy"],
    sections: [
      ["Cuenta y autenticación", "Account and authentication",
        "La persona física titular de FaktuDash es responsable del tratamiento de los datos de cuenta, las consultas, la seguridad y la medición opcional de esta beta gratuita. Para prestar el servicio solicitado y gestionar invitaciones tratamos tu correo, nombre, perfil, preferencias, plan y estado de acceso (art. 6.1.b RGPD). Supabase Auth gestiona credenciales, verificación, recuperación, sesiones y segundo factor. Sin los datos de acceso no podemos abrir tu cuenta.",
        "The individual running FaktuDash is the controller for account data, enquiries, security and optional analytics in this free beta. To provide the requested service and manage invitations we process email, name, profile, preferences, plan and access status (GDPR Art. 6(1)(b)). Supabase Auth handles credentials, verification, recovery, sessions and second factors. Access details are required to open an account."],
      ["Contacto y soporte", "Contact and support",
        "Usamos nombre, correo, motivo, plan elegido y mensaje para responder y tramitar solicitudes. La base es la relación contractual o precontractual, el interés legítimo en responder consultas y mejorar el servicio (art. 6.1.f) o la obligación de atender derechos (art. 6.1.c). Cuando se habilita el envío, Resend transmite el mensaje al buzón profesional correspondiente. No guardamos el texto en Supabase ni en el almacenamiento local del formulario. No envíes documentos fiscales ni datos sensibles.",
        "We use your name, email, reason, selected plan and message to respond and handle requests. Grounds are contract or pre-contract steps, legitimate interest in responding and improving the service (Art. 6(1)(f)), or legal duties to address rights (Art. 6(1)(c)). When enabled, Resend delivers messages to the relevant professional inbox. We do not save message text in Supabase or form local storage. Do not send tax documents or sensitive data."],
      ["Seguridad y analítica", "Security and analytics",
        "Por interés legítimo en prevenir abusos tratamos IP, datos técnicos de petición, contadores seudonimizados y registros de actividad. Solo con consentimiento (art. 6.1.a) y si se activa, Google Analytics 4 mide visitas y acciones en portada, precios, contacto y soporte público. Google procesa identificadores del navegador, datos técnicos y la IP para estimar la ubicación. La medición no es anónima. No enviamos campos de formularios, parámetros de URL, datos de facturación ni actividad privada. No usamos Google Signals ni personalización de anuncios. Rechazar no limita el servicio. Retira el permiso desde Configurar cookies sin afectar a los tratamientos anteriores.",
        "For our legitimate interest in preventing abuse we process IP addresses, technical request data, pseudonymous counters and activity records. Only with consent (Art. 6(1)(a)) and when enabled, Google Analytics 4 measures visits and actions on the home, pricing, contact and public support pages. Google processes browser identifiers, technical data and IP addresses for approximate location. Measurement is not anonymous. We exclude form contents, URL parameters, billing data and private activity. Google Signals and ads personalisation are off. Refusal does not limit access. Withdraw permission in Cookie settings without affecting earlier processing."],
      ["Información de terceros", "Third-party data",
        "Si decides los fines y medios del tratamiento de datos de tus clientes, eres responsable de su licitud y transparencia. La persona titular de FaktuDash actuaría como encargada para alojar y procesar esos datos siguiendo tus instrucciones. Durante la evaluación utiliza información ficticia. Antes de introducir datos reales se requiere un acuerdo de encargo formalizado y habilitación expresa.",
        "If you determine the purposes and means of processing client data, you are responsible for lawfulness and transparency. The individual running FaktuDash would act as processor to host and process that data under your instructions. Use fictional information during evaluation. Real data requires an executed processing agreement and explicit authorisation first."],
      ["Proveedores y transferencias", "Providers and transfers",
        "Vercel aloja la web y ejecuta el servidor. Supabase presta autenticación, base de datos y almacenamiento en la región de Irlanda. Pueden intervenir Resend, el proveedor del buzón y Google si se habilitan sus funciones. La ubicación de la base no excluye el acceso desde fuera del EEE. Antes de cada transferencia se deben comprobar destinatarios, decisiones de adecuación o garantías como cláusulas contractuales tipo y medidas adicionales. Solicita información y copia de las garantías por el canal de privacidad.",
        "Vercel hosts the site and runs the server. Supabase provides authentication, database and storage in the Ireland region. Resend, the mailbox provider and Google may participate when enabled. Database location does not rule out access outside the EEA. Recipients, adequacy decisions or safeguards such as standard contractual clauses and supplementary measures must be checked before transfers. Request information and copies through the privacy channel."],
      ["Conservación y gestión", "Retention and management",
        "Los datos operativos se mantienen mientras dure la cuenta. Las solicitudes se conservan hasta que se resuelvan y los registros de seguridad mientras sean necesarios para investigar incidencias. Los contadores caducan según su ventana, como máximo en 24 horas, con limpieza gradual en nuevas peticiones. Al terminar procede suprimir o bloquear los datos necesarios para obligaciones y posibles responsabilidades durante los plazos aplicables. La eliminación de la cuenta en Ajustes no borra copias locales, correos o copias de seguridad de forma instantánea. Queda por validar la conservación de copias y correos. En Google Analytics, la conservación de datos de usuarios y eventos está configurada en dos meses sin reinicio por nueva actividad. Los informes agregados pueden conservarse más tiempo.",
        "Operational data is kept during the account term. Requests are retained until resolved and security records as needed to investigate incidents. Counters expire within their window, at most 24 hours, with gradual cleanup on new requests. At termination data should be deleted or restricted as required for legal obligations and liability periods. Deleting your account in Settings does not instantly erase local copies, emails or backups. Backup and mailbox retention still need confirmation. Google Analytics user and event data retention is set to two months without resetting on new activity. Aggregate reports may be kept longer."],
      ["Tus derechos", "Your rights",
        "Solicita acceso, rectificación, supresión, limitación, oposición o portabilidad cuando proceda mediante el motivo Privacidad y protección de datos. Verificaremos tu identidad de forma proporcionada. La exportación CSV de facturas de Pro y Premium es independiente del ejercicio gratuito de derechos. Puedes reclamar ante la Agencia Española de Protección de Datos.",
        "Request access, correction, erasure, restriction, objection or portability as applicable using Privacy and data protection. We will verify identity proportionately. Pro and Premium invoice CSV exports are separate from exercising your rights free of charge. You may complain to the Spanish Data Protection Agency."],
    ],
  },
  cookies: {
    title: ["Política de cookies", "Cookie policy"],
    sections: [
      ["Sesión y seguridad", "Session and security",
        "La persona física titular de FaktuDash gestiona el uso de cookies en la beta gratuita. Supabase y FaktuDash utilizan cookies propias sb-…-auth-token y sus fragmentos y verificadores para autenticación y recuperación. Duran la sesión o hasta 30 días por escritura si eliges recordarla. faktudash-remember-session guarda esa elección durante la sesión o un año al activarla. faktudash-cookie-v2 marca la actualización de sesiones antiguas durante 30 días. Bloquearlas puede impedir el acceso.",
        "The individual running FaktuDash manages cookies for the free beta. Supabase and FaktuDash use first-party sb-…-auth-token cookies, chunks and verifiers for authentication and recovery. They last for the session or up to 30 days per write if remembered. faktudash-remember-session stores the choice for the session or one year if enabled. faktudash-cookie-v2 marks upgraded legacy sessions for 30 days. Blocking them can prevent access."],
      ["Preferencias y copias locales", "Preferences and local copies",
        "FaktuDash guarda el idioma elegido en faktudash_locale un año, y el tema en el almacenamiento local faktudash-theme hasta cambiarlo o borrarlo. Las copias locales opcionales de clientes, presupuestos y facturas pueden contener datos personales y permanecen hasta descartarlas o borrar los datos del sitio. Evítalas en equipos compartidos. El formulario de contacto ya no guarda borradores. Puedes borrar las copias anteriores desde el navegador.",
        "FaktuDash stores your selected language in faktudash_locale for one year and theme in local storage under faktudash-theme until changed or cleared. Optional local client, quote and invoice drafts may include personal data and remain until discarded or site data is cleared. Avoid shared devices. Contact no longer saves drafts. Clear previous copies in your browser."],
      ["Decisión y medición opcional", "Choice and optional measurement",
        "FaktuDash conserva tu elección, la versión y la fecha en el almacenamiento local faktudash-consent-v2 durante 180 días. Este plazo es independiente de los dos meses de conservación de datos de usuarios y eventos en Analytics. Sin aceptación no se carga Google Analytics. Si se configura y aceptas, Google utiliza _ga y _ga_<ID> para distinguir navegadores y sesiones en las páginas públicas. Se configura una duración de 180 días sin renovación automática. Rechazar no limita el acceso. No usamos publicidad ni remarketing. Los pagos están desactivados. Puedes rechazar, retirar o modificar tu decisión aquí o al pie de página.",
        "FaktuDash saves your choice, version and date in local storage under faktudash-consent-v2 for 180 days. This period is independent of the two-month retention setting for user and event data in Analytics. Google Analytics does not load without consent. When configured and accepted, Google uses _ga and _ga_<ID> to distinguish public site browsers and sessions. Expiry is configured at 180 days without automatic renewal. Refusal does not limit access. We do not use advertising or remarketing. Payments are disabled. Reject, withdraw or change your choice here or in the footer."],
    ],
  },
  terminos: {
    title: ["Términos y condiciones de uso", "Terms of use"],
    sections: [
      ["Acceso y uso", "Access and use",
        "Una persona física ofrece esta beta gratuita de FaktuDash para que profesionales y pequeñas empresas evalúen la gestión de su facturación. Solicita acceso y espera la confirmación. Usa una cuenta propia, protege contraseña y segundo factor e informa a soporte si sospechas un acceso indebido. Se prohíbe el fraude y el uso de datos sin autorización.",
        "An individual offers this free beta of FaktuDash for professionals and small businesses evaluating invoicing workflows. Request access and wait for confirmation. Use your own account, protect your password and second factor and report suspected misuse. Fraud and unauthorised data use are prohibited."],
      ["Planes y disponibilidad", "Plans and availability",
        "Rigen los límites publicados en Planes para tu nivel autorizado. Facturas y presupuestos consumen cuota al crearse, incluso en borrador. Una reducción de plan conserva los documentos, pero puede impedir nuevas altas. Los pagos están desactivados. No hay renovación ni conversión automática a un plan de pago. Antes de una posible comercialización se revisarán los requisitos legales y se comunicarán las condiciones y precios. Cualquier contratación requerirá tu aceptación expresa.",
        "The limits on Plans apply to your authorised level. Invoices and quotes count when created, including drafts. Downgrades preserve documents but may block new records. Payments are disabled. There is no renewal or automatic conversion to paid access. Any commercial offer will require prior legal review, disclosure of terms and prices and your express acceptance."],
      ["Finalización y reclamaciones", "Termination and complaints",
        "Puedes dejar de participar, pedir ayuda para exportar y cerrar la cuenta en Ajustes. Conserva tus copias antes de borrarla. Se puede limitar el acceso por abuso o riesgo de seguridad. Las incidencias, cambios y reclamaciones se atienden por soporte. Se aplica la legislación española respetando la protección y los tribunales imperativos que correspondan, incluidos los de consumidores cuando proceda.",
        "You can leave, request export assistance and close your account in Settings. Keep copies before deletion. Access may be limited for abuse or security risks. Support handles issues, changes and complaints. Spanish law applies subject to mandatory protections and jurisdiction, including applicable consumer rights."],
      ["Límites fiscales de la beta", "Tax limitations during beta",
        "Utiliza datos ficticios. La generación de documentos es de evaluación. No se ha verificado la adaptación al reglamento de sistemas informáticos de facturación ni a VERI*FACTU. No se ofrece certificación, declaración responsable ni garantía de remisión a la AEAT. No utilices estos documentos para cumplir obligaciones fiscales.",
        "Use fictional data. Document generation is for evaluation. Conformity with Spanish invoicing system rules or VERI*FACTU has not been verified. No certification, producer declaration or guaranteed transmission to the Spanish tax authority is provided. Do not use these documents to fulfil tax obligations."],
    ],
  },
  beta: {
    title: ["Beta privada", "Private beta"],
    sections: [
      ["Invitaciones", "Invitations",
        "Revisamos las solicitudes individualmente. Pedir acceso o indicar un plan no crea una cuenta, garantiza una plaza ni inicia un pago. Si ya tienes acceso, inicia sesión como de costumbre.",
        "Requests are reviewed individually. Requesting access or indicating a plan does not create an account, guarantee a place or start billing. Existing users can sign in as usual."],
      ["Alcance de las pruebas", "Scope of testing",
        "Evalúa clientes, presupuestos y facturas con datos ficticios. Los lotes de Premium generan borradores que requieren revisión manual. Puede haber errores, interrupciones y cambios de funcionalidad. Guarda copias propias y consulta los límites fiscales de los términos antes de probar la emisión.",
        "Evaluate clients, quotes and invoices with fictional data. Premium batches create drafts requiring manual review. Errors, interruptions and feature changes are possible. Keep your own copies and read the tax limitations in the terms before testing issuance."],
    ],
  },
  encargo: {
    title: ["Borrador de acuerdo de encargo del tratamiento", "Draft data processing agreement"],
    sections: [
      ["Partes, objeto y duración", "Parties, subject and term",
        "Este borrador requiere identificar a ambas partes y formalizar un acuerdo antes de tratar datos reales. El profesional responsable encargará al titular de FaktuDash, durante el servicio, alojar, organizar, consultar, exportar y suprimir datos identificativos, de contacto, económicos y fiscales de sus clientes y representantes para gestionar presupuestos y facturación. Se excluyen categorías especiales.",
        "Both parties must be identified and an agreement executed before processing real data. During the service, the professional controller would instruct the FaktuDash operator to host, organise, retrieve, export and erase identity, contact, financial and tax details of clients and representatives for quotes and invoicing. Special categories are excluded."],
      ["Instrucciones y seguridad", "Instructions and security",
        "El responsable determinará la base y dará instrucciones documentadas, también para transferencias. El encargado limitará accesos a personal sujeto a confidencialidad, advertirá de instrucciones ilícitas y aplicará medidas según riesgo. El anexo deberá concretar aislamiento por usuario, autenticación, cifrado, copias, restauración y verificación periódica.",
        "The controller will determine lawful grounds and document instructions including transfers. The processor will restrict access to personnel bound by confidentiality, report unlawful instructions and implement risk-based measures. The annex must specify user isolation, authentication, encryption, backups, recovery and regular verification."],
      ["Subencargos y asistencia", "Subprocessors and assistance",
        "La intervención de Vercel y Supabase requerirá autorización escrita, obligaciones equivalentes, aviso previo de cambios y posibilidad de oposición. El encargado responderá por sus subencargados, notificará brechas sin dilación indebida con la información disponible y asistirá en derechos, seguridad, evaluaciones de impacto y consultas previas.",
        "Using Vercel and Supabase will require written authorisation, equivalent duties, advance change notices and an opportunity to object. The processor will remain responsible for subprocessors, notify breaches without undue delay with available details and assist with rights, security, impact assessments and prior consultations."],
      ["Control y devolución", "Oversight and return",
        "El encargado aportará evidencias y permitirá auditorías e inspecciones. Al finalizar, devolverá o eliminará los datos y copias a elección del responsable, salvo obligación legal de conservación. Deben acordarse formato, plazos de borrado y rotación de respaldos antes de la firma.",
        "The processor will provide evidence and allow audits and inspections. At termination it will return or delete data and copies as chosen by the controller unless retention is legally required. Format, deletion deadlines and backup rotation must be agreed before signature."],
    ],
  },
} satisfies Record<string, DocumentCopy>;
