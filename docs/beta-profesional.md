# FaktuDash · Beta privada

Revisión de 29 de diciembre de 2026 sobre `020321d` de master. Candidata a revisión privada. No autoriza producción. Las guías y resultados anteriores describen revisiones distintas.

## Qué cambió y por qué

La portada pública respondía 200 y el dominio sin www 307 hacia www. Se comprobó el título, el enlace canónico y la llamada a la demo. La portada ahora centra la propuesta y enlaza al formulario, los planes y la ayuda. Mantiene el verde petróleo, acento naranja, fondos cálidos y cursiva de V2. La ruta aislada /demo solo usa ejemplos y queda fuera del índice. Se ha conservado el editor de pruebas. El acceso desde el panel sigue usando los permisos existentes.

| Área | Archivos principales |
|---|---|
| Portada, precios, ayuda e idiomas | app/page.tsx, app/pricing, app/support, app/product.css, components/public-header.tsx, components/pricing-card.tsx, lib/i18n.ts |
| Acceso y límites | app/(auth), app/actions/auth.ts, components/register-form.tsx, lib/plan-limits.ts, app/(private)/settings/billing |
| Contacto | app/contact, components/contact-form.tsx, app/api/contact, lib/contact*.ts, lib/beta-config.ts, lib/rate-limit.ts, lib/supabase/server.ts |
| Legal y privacidad | app/legal, lib/legal.ts, components/legal-page.tsx, components/legal-footer.tsx, components/consent.tsx, lib/measurement.ts |
| SEO | lib/seo.ts, lib/site-url.ts, app/layout.tsx, app/opengraph-image.tsx, app/robots.ts, app/sitemap.ts, proxy.ts |
| Controles | .env.example, scripts/check-launch.mjs, scripts/verify-ui.mjs y tests de contacto, base de datos y seguridad estática |

Inventario exacto con `git diff --name-status 020321d...HEAD`. Sin dependencias nuevas, SQL remoto, seeds, cambios de dominio ni activación de Stripe.

## Acceso, entornos y planes

Mantener `BETA_MODE=true`, `PAYMENTS_ENABLED=false` y `STRIPE_LIVE_ENABLED=false`. El registro web y su acción de servidor redirigen a solicitar acceso. El proveedor de autenticación constituye una vía independiente. En [Supabase Auth](https://supabase.com/docs/guides/auth/general-configuration) comprobar primero en staging que el alta de usuarios nuevos está desactivada y que los usuarios existentes conservan acceso, MFA y recuperación. Revisar también proveedores externos y altas anónimas. No considerar cerrada la beta hasta comprobar esa configuración en el entorno de destino.

Revisar solicitudes manualmente. Aprobar solo las pertinentes y provisionar desde administración de Auth una cuenta nueva con contraseña aleatoria que no se comparte. Probar primero el flujo de recuperación del propio sitio para que el titular establezca su contraseña desde su navegador. No enviar claves por correo. El callback actual intercambia códigos PKCE, por lo que un enlace de invitación implícito no equivale a ese flujo. Verificar el correo, los enlaces admitidos y la entrega con cuentas sintéticas antes de invitar. La selección de plan en el formulario es una preferencia, nunca una concesión.

Los precios, topes y capacidades en TypeScript proceden de [plan-limits](../lib/plan-limits.ts). Gratis 0 €, 5 clientes y 20 documentos. Pro 9,99 €, 50 y 100, logo, copia y CSV. Premium 29,99 €, sin tope comercial, añade borradores mensuales por lote con revisión individual. Los tres permiten facturas y presupuestos. No hay emisión programada. Las cuotas se computan por creación en UTC. El disparador PostgreSQL vuelve a imponer los topes en escritura. Contrastar ambos lados al cambiar la configuración. Los historiales de las dos bases incluyen el cambio de capacidad de Pro. El historial no prueba la ejecución de todas las reglas de [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) en remoto.

## Configuración segura

- Ver [variables de ejemplo](../.env.example). No reutilizar claves, buzones reales ni datos de producción en pruebas. La preview autenticada requiere `APP_ENV=test`, proyecto de pruebas con URL y credenciales propias y las dos referencias Supabase distintas. Sin aislamiento se mantiene bloqueada. Añadir a las URL de retorno autorizadas de Auth solo el callback de la preview privada que se vaya a probar. El correo de preview usa el origen asignado por Vercel.
- `CONTACT_ENABLED=false` hasta disponer de proveedor, límite compartido y buzón probado. `CONTACT_FROM_EMAIL` es un remitente verificado, `CONTACT_TO_EMAIL` el destino privado y `EMAIL_API_KEY` una clave exclusiva de envío. Ninguno es público. Quitar las antiguas variables públicas de correo después de revisar dónde siguen en uso. No utilizarlas para datos personales.
- `VERIFIED_CONTACT_CHANNELS` admite una lista separada por comas. Cada código publica su alias solo tras verificar recepción y respuesta. Los códigos contact, support, privacy y legal corresponden a contacto, soporte, privacidad y legal en el dominio oficial. Si no existe ninguno, se explica la indisponibilidad y se remite a quien envió la invitación personal. No hay alternativa pública verificada para visitantes nuevos.
- Resend es opcional. Su [nivel gratuito](https://resend.com/pricing) publica 100 correos diarios y 3000 mensuales. Verificar el cupo compartido, no añadir tarjeta, no activar extras y mantener apagado si pudiese generar coste. Validar en un subdominio de envío los registros DKIM y SPF y el MX de retorno que muestre el proveedor. Revisar alineación DMARC y evitar duplicar SPF. No sustituir los MX de recepción del dominio principal. Probar entrega, rebotes y Reply-To con buzones de ensayo autorizados.
- El [envío](https://resend.com/docs/api-reference/emails/send-email) usa texto plano, asunto de catálogo, remitente fijo y respuesta validada. JSON limitado a 16 KiB, origen coincidente y campo trampa. El RPC compartido limita a 4 intentos por origen y dirección cada 15 minutos, 1 por contenido cada 5 minutos y 40 globales por ventana de 24 horas. Los fallos consumen cuota. Fuera de Vercel se comparte un origen anónimo. La [clave de idempotencia](https://resend.com/docs/dashboard/emails/idempotency-keys) protege reintentos durante 24 horas. No se guarda el mensaje en la base. El identificador de aceptación no prueba entrega al buzón.
- Titular en Vercel, variables de servidor `LEGAL_OWNER_NAME`, `LEGAL_OWNER_TYPE`, `LEGAL_ADDRESS`, `LEGAL_TAX_ID` y `LEGAL_REGISTRY` si procede. Con `LEGAL_PUBLICATION_APPROVED=false` no se renderizan. Solo tras autorización expresa, completar los campos, validar el alias profesional y aprobar la publicación. El nombre, condición, domicilio, NIF, registro aplicable y correo profesional serán visibles en aviso y privacidad, incluso en el HTML. No subir documentos, fotos ni estos valores al repositorio.

## Protección de datos y revisión legal

Textos ES y EN con la misma estructura. Son borradores para revisión profesional, no acreditan cumplimiento.

| Fuente oficial | Aplicación y asunto pendiente |
|---|---|
| [LSSI, arts. 10, 21, 22, 27 y 28](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758) | Identidad, comunicación efectiva y preferencias. Sin campañas ni venta activa. Revisar información previa y confirmación si se abre contratación. |
| [RGPD, arts. 5, 6, 12 a 22, 28, 32 a 36 y 44 a 49](https://eur-lex.europa.eu/eli/reg/2016/679/oj?locale=es) y [LOPDGDD, arts. 11 y 32](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673) | Separar gestión de cuentas, atención y seguridad del tratamiento por cuenta de clientes. Documentar bases, ponderación del interés legítimo, ejercicio de derechos, conservación, bloqueo, incidentes, copias, supresión y garantías de transferencias. Formalizar el encargo y anexos antes de datos reales. |
| [Guía de cookies AEPD](https://www.aepd.es/guias/guia-cookies.pdf) | Misma visibilidad para aceptar y rechazar. Almacenamiento opcional según elección, retirada y revisión de finalidades y proveedores. |
| [TRLGDCU, arts. 3, 59, 60, 97 y siguientes](https://www.boe.es/buscar/act.php?id=BOE-A-2007-20555) | La audiencia es profesional. Si intervienen consumidores, evaluar también servicios digitales con aportación de datos y sus excepciones, precio final con impuestos, información previa, desistimiento, conformidad y reclamaciones antes de abrir. |
| [AEAT, declaración responsable](https://www3.agenciatributaria.gob.es/Sede/iva/sistemas-informaticos-facturacion-verifactu/cuestiones-generales/certificacion-sistemas-informaticos_.html) | Mantener solo evaluación con datos ficticios. Falta validar la versión, sus requisitos fiscales y la declaración que corresponda. |

Revisar y formalizar las condiciones aplicables de [Supabase](https://supabase.com/legal/dpa), [Vercel](https://vercel.com/legal/dpa), [Resend](https://resend.com/legal/dpa), proveedor receptor aún sin identificar y [Google](https://business.safety.google/adsprocessorterms/) si se habilitan. Dos proyectos de base en Irlanda no garantizan residencia exclusiva. Confirmar entidades, regiones de ejecución, soporte, subencargados, ubicaciones, adecuación o cláusulas tipo, medidas adicionales y ciclos de borrado por contrato. Las condiciones publicadas no prueban aceptación de acuerdos. La cuenta de Vercel figura en Hobby. Revisar [restricciones de uso comercial](https://vercel.com/legal/terms) antes de evolucionar el proyecto. No se ha contratado un plan.

## Medición y buscadores

Para indexar la versión aprobada usar `APP_ENV=production`, `VERCEL_ENV=production` y `NEXT_PUBLIC_SITE_URL=https://www.faktudash.com`. Los entornos restantes sirven noindex y excluyen rutas del sitemap. Comprobar el host canónico y la redirección real del dominio raíz. No cambiar DNS del dominio web como parte de esta rama. La traducción sigue la cookie de idioma, español por defecto. Sin URLs diferenciadas no se declaran idiomas alternativos ficticios. La PR excluye los borradores legales. Consulta la [auditoría de Search Console](search-console.md) para el control de indexación por página tras su autorización.

1. En [Search Console](https://support.google.com/webmasters/answer/9008080?hl=es), añadir la propiedad de dominio y verificar el TXT indicado por Google, sin sustituir otros registros. Alternativa para prefijo URL, cargar solo el contenido de verificación en `GOOGLE_SITE_VERIFICATION`. Enviar /sitemap.xml tras la publicación. Inspeccionar primero /pricing y /contact, luego portada y ayuda. Revisar canonical, rastreo y experiencia móvil.
2. En GA4 crear una propiedad y un flujo web exclusivo para www. Desactivar la [medición mejorada](https://support.google.com/analytics/answer/9216061?hl=es), cambios de historial, interacciones de formularios, señales, publicidad, datos aportados por usuarios y enlaces publicitarios. Configurar y documentar retención mínima, filtros internos y acuerdos antes de copiar el ID G- de diez caracteres en `NEXT_PUBLIC_GA_MEASUREMENT_ID` únicamente en producción. Recompilar. Vacío o inválido mantiene el servicio apagado.
3. [Consent Mode básico](https://developers.google.com/tag-platform/security/guides/consent) usa almacenamiento local de decisión por 180 días. Tras consentimiento se crea un documento vacío desechable, se deniegan los cuatro permisos por defecto y solo se concede analytics_storage. La [configuración](https://developers.google.com/analytics/devguides/collection/ga4/reference/config) anula la página automática, la referencia y el título dinámico. Solo se usan rutas públicas permitidas, sin query ni hash. Eliminar el documento y las cookies al revocar. La política describe también sesión, idioma, tema y borradores opcionales. Verificar la expiración y peticiones reales antes de activar la propiedad.
4. `page_view` manual, `pricing_view` al ver la comparación, `cta_click` al pulsar una acción etiquetada y `plan_selected` al elegir plan. Solo se admiten valores de catálogo. `contact_submit_success` tras aceptación, `beta_access_request` solo para acceso aceptado por el correo, nunca para una aprobación de plaza. El gestor excluye todo el registro y la autenticación. Los eventos `signup_started` y `signup_completed` permanecen sin envío, incluso si se abre el registro. Requieren una revisión independiente antes de activarlos. En Administración → Eventos, marcar como [eventos clave](https://support.google.com/analytics/answer/9267568?hl=es) los resultados relevantes tras comprobarlos. Evitar sumar contacto y acceso como dos solicitudes independientes.

## Contenidos para España

Muestra cualitativa de resultados del 29 de diciembre. Sin cifras de volumen ni dificultad cuantificada. La consulta general compite con páginas comerciales especializadas como [Anfix](https://www.anfix.com/autonomos) y [FacturaYa](https://facturaya.es/). En limpieza aparecen soluciones de gestión sectorial como [TECNIJOB](https://www.tecnijob.com/limpieza/) y [Fati](https://www.fati.es/sectores/servicios-de-limpieza). Competencia observada y oportunidad editorial son estimaciones, pendientes de validar en Search Console.

| Prioridad | Intención y búsqueda | Acción propuesta |
|---|---|---|
| 1 | Comparar programa de facturación para autónomos o software para pequeñas empresas, competencia alta | Portada y planes con topes y capacidades verificables. Medir impresiones, clics y solicitudes por página. |
| 1 | Resolver facturación mensual para autónomos y evaluar software de facturación recurrente, intención mixta | Ampliar la guía de ayuda con selección de periodo, servicios habituales, extras y control de duplicados. Diferenciar lote manual de emisión automática. |
| 2 | Crear facturas y presupuestos online, gestionar clientes y facturas online, competencia amplia | Guía práctica de borrador, desglose de IVA y revisión con ejemplos sintéticos. Enlazar a ayuda y límites del plan. |
| 3 | Programa de facturación para empresas de limpieza o mantenimiento, competencia vertical | Validar demanda antes de crear una guía de cuotas y servicios adicionales. Incluir jardinería solo con casos propios útiles. No prometer planificación de rutas, fichajes o nóminas. |

Revisar consultas, CTR y posición por dispositivo y país a 30, 60 y 90 días desde indexación. Consolidar páginas que respondan a la misma intención. Sin evidencia de vinculación local no se crean fichas o páginas de Málaga o Andalucía.

## Verificación y salida

Ejecutar los controles del README y `npm run check:launch`. Este último solo comprueba configuración. Antes de fusionar exigir revisión humana, pruebas aisladas de Auth y Storage, recepción real, revisión de privacidad y aprobación del titular. El runbook privado detalla publicación y reversión. No activar pagos ni promocionar la preview automáticamente.

## Resultados locales del 29 de diciembre

Node 24.12.0, Next 16.4.6. Se emplearon variables y cuentas sintéticas, servidor Next de bucle local y herramientas de navegador ya presentes fuera del proyecto. Ninguna petición de ensayo se envió a un buzón real.

| Control | Evidencia |
|---|---|
| Compilación limpia, control PostCSS, TypeScript y ESLint | Superados |
| node --test | 73 superadas, 0 fallos, 3 omitidas tras añadir las pruebas de Search Console. Incluye PGlite con migraciones, cuotas, RLS, estados y caducidad de contadores. Sin ejecución de las tres pruebas remotas de aislamiento de usuarios y Storage |
| npm audit y firmas | 0 vulnerabilidades informadas. 359 firmas verificadas y 103 atestaciones verificadas |
| Playwright Chromium | 224 comprobaciones de página, 7 anchos entre 320 y 1920, ambos temas e idiomas. Interacción con demo aislada, formulario, teclado, compartir y diálogos |
| Revisión complementaria | 130 combinaciones de ruta, ancho e idioma. 37 destinos internos con comprobación HTTP y anclas. Firefox y WebKit, 20 combinaciones cada uno, sin desbordamiento detectado |
| axe-core | 52 análisis WCAG automatizados sobre 13 rutas, dos idiomas, 320 y 1440. Sin infracciones detectadas en esas reglas. No acredita conformidad completa |
| Correo | Navegador y API locales con RPC y proveedor de ensayo. Rechazo de origen, tamaño, trampa y correo inválido. Sin proveedor 503, error o ausencia de ID 502, aceptación 200, duplicado 429. Sin almacenamiento local del mensaje |
| GA4 | Host canónico simulado en Playwright, todas las rutas interceptadas hacia loopback. Cero solicitudes a Google antes de aceptar y tras rechazar. Al aceptar se interceptó la solicitud de etiqueta con un doble local que registró comandos. Una visita por cambio de página, eventos sin query ni valores introducidos y retirada sin nuevas cargas. No se verificó la propiedad, la ejecución del script remoto ni la recepción en Google |
| Preparación para lanzamiento | check:launch falla por configuración sin aprobar. No hay autorización para producción |

Lighthouse 13.9.1 móvil local, una ejecución por ruta. No mide Core Web Vitals de campo ni INP real. El único fallo SEO fue la cabecera de no indexación de localhost, que se conserva deliberadamente.

| Ruta | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|---:|
| / | 98 | 100 | 100 | 66 | 0,8 s | 0 | 170 ms |
| /pricing | 99 | 100 | 100 | 66 | 0,8 s | 0 | 110 ms |
| /contact | 93 | 100 | 100 | 66 | 0,8 s | 0 | 300 ms |
| /support | 99 | 100 | 100 | 66 | 0,8 s | 0 | 110 ms |
