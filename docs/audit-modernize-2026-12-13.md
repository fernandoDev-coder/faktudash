# FaktuDash: AUDIT y MODERNIZE, 13 de diciembre de 2026

Rama: `fix/mobile-resilience`. PR: [#17](https://github.com/fernandoDev-coder/faktudash/pull/17).
Base de la revisión: `f611b3380efee071c762c166e7f71cc9fae2836b`.
Herramientas: Webcraft Guard 2.4, Frontend Design, Modern Web Guidance,
Web Design Guidelines, Node 24.12.0, Playwright 1.65.2 y Gitleaks 8.30.1.

## Estado de publicación

**BLOQUEADO** mientras no exista evidencia de rotación/revocación tras el
incidente y de aislamiento RLS y almacenamiento en un Supabase de integración.
La autorización de publicación está condicionada a satisfacer estos controles.
Las pruebas con transporte simulado y datos sintéticos no los sustituyen.

## Hallazgos y cambios

| ID | Gravedad | Evidencia y decisión |
|---|---|---|
| SEC-01 | Crítica | `origin/master` todavía contiene el cargador de PostCSS. La PR lo elimina en `a5a491f`. Hashes y vínculo con el despliegue actual en `SECURITY_CLEANUP.md`. No se ejecutó el cargador. |
| SEC-02 | Crítica, pendiente | Sin evidencia de rotación de credenciales. Vercel responde 403 al inventario sin descifrado; CLI alternativo no disponible. |
| DEP-01 | Crítica/moderada, corregida | Auditoría inicial: 9 avisos. Actualización compatible de Next/config ESLint, cross-spawn y typescript-eslint; auditoría posterior: 0. Manifest y lockfile se actualizan juntos. |
| SEC-03 | Alta, corregida en código | El webhook ignoraba errores de escritura y podía confirmar eventos sin sincronizar la suscripción. Ahora propaga fallos, permite el reintento y comprueba la marca final de procesamiento. Pruebas aisladas de fallo/repetición y preservación de acceso vitalicio/admin. |
| SEC-04 | Alta, pendiente de integración | Concurrencia y orden de eventos Stripe y atomicidad de operaciones fiscales existentes requieren sandbox/BD aislados. No se añaden migraciones no verificadas ni se cambia el cálculo fiscal. |
| AUTH-01 | Media, corregida | Cookies de autenticación con `Secure` en producción, también al renovar. Fallback de destino de email de producción independiente de cabeceras enviadas por el cliente. |
| UX-01 | Alta, corregida | La paleta dejaba escapar el foco al contenido de fondo. Diálogo nativo y retorno al invocador. Menús con acceso por teclado y Escape. |
| DATA-01 | Alta, corregida | Al bloquear localStorage desaparecía el formulario; JSON corrupto se eliminaba automáticamente. Recuperación validada y explícita, conservación del original, aviso de almacenamiento, separación por usuario y restauración de varias líneas controladas. |
| A11Y-01 | Media, corregida | Botones ámbar con texto blanco de bajo contraste. Se conserva el fondo y se usa texto oscuro. Etiquetas explícitas en la generación mensual, tablas con scroll local identificado y foco por teclado. |
| MOB-01 | Media, corregida | Desbordamiento de gastos a 1024 px; columnas con mínimos flexibles. Documentos en móvil con cabecera apilada y tabla de conceptos desplazable. A4 se mantiene al imprimir. |
| DATA-02 | Alta, corregida en código | La subida de logo borraba primero los anteriores. Se conservan para recuperación si falla la subida/escritura. Esto puede acumular archivos; no se elimina información automáticamente. |
| UPLOAD-01 | Media, corregida | Límite global de 3 MB incompatible con gastos de hasta 5 MB. Se fija un techo de 6 MB para multipart; se mantienen validaciones de tamaño/MIME existentes. No es un análisis antivirus de adjuntos. |
| CSV-01 | Media, corregida | Prefijos de fórmula con controles, espacios y variantes Unicode. Escape centralizado y pruebas. El tratamiento tras guardar/reabrir en hojas de cálculo queda fuera de lo verificado. |
| SEO-01 | Media, corregida | Canonical/título propios para precios, contacto y páginas legales; retirada la referencia a un favicon inexistente. |
| BROWSER-01 | Media, corregida | WebKit no decodificaba imágenes al aplicar upgrades HTTPS en la vista HTTP local. Excepción limitada al loopback HTTP; todos los hosts remotos conservan la directiva. |

## Seguridad y alcance

Se inventariaron los archivos versionados con hashes y señales estáticas de
ejecución dinámica, ofuscación, sinks y credenciales; no se encontraron esas
señales en el árbol revisado. Se revisaron acciones, rutas API, cookies, CSP,
redirecciones, límites de planes, Stripe, webhooks, SQL/RLS y políticas de
almacenamiento. Esto no demuestra ausencia de código malicioso ni que la BD
desplegada coincida con los archivos SQL.

Se conserva el aislamiento por propietario y los controles administrativos.
La CSP mantiene nonces, strict-dynamic, object-src y frame-ancestors. Se documenta
una diferencia deliberada de entorno para HTTP loopback; no se permite eval en
producción. No se cambiaron los cálculos, impuestos, emisión/anulación ni las
funciones futuras AEAT. No se atribuye cumplimiento VeriFactu.

Gitleaks examinó el código versionado y las 73 revisiones alcanzables con
`--log-opts=--all`: sin coincidencias. Un barrido adicional de todo el directorio
detectó claves internas generadas en `.next`; se separó de la comprobación de
fuentes. No se crean exclusiones amplias para ocultar secretos. Los informes
redactados y el bundle quedan fuera del repositorio.

## Limpieza y diseño

Se identificaron cinco SVG de la plantilla (file, globe, window, vercel y next)
sin referencias literales ni cargadores locales. Se conservan: las URLs de logos
pueden venir de la BD y no se ha verificado ese uso indirecto. Se preserva el código
fiscal de futuro usado por documentación/pruebas. No se añaden dependencias de
interfaz. El scroll al inicio usa la plataforma en lugar de un bucle manual.
Se retira `getConfiguredSuperAdminEmails`, sin consumidores directos, dinámicos
ni referencias en scripts/tests; su export vacío tampoco aparecía en el bundle
compilado. TypeScript comprueba imports y parámetros sin uso.
Las decisiones visuales se recogen en `DESIGN.md`.

## Verificación y límites

PASS significa ejecutado con las aserciones indicadas; FAIL conserva un resultado
observado; NOT RUN identifica lo no completado. Las pruebas y revisiones finales
se incorporarán a esta tabla al terminar su ejecución.

| Comprobación | Estado y evidencia |
|---|---|
| PostCSS, comparación exacta como texto | PASS antes de instalar/compilar. |
| `npm audit` | PASS, 0 avisos; `npm-audit-normalized.json`. |
| Secretos, fuentes e historial | PASS para las reglas de Gitleaks; `gitleaks-source.json`, `gitleaks-all-refs.json`. |
| Pruebas Node | PASS: 46 de 49; 3 RLS omitidas; `tests-final-03.log`. |
| Lint y TypeScript | PASS para la implementación revisada; `lint-final-02.log`, `typecheck-final.log` y comprobación de símbolos sin uso. |
| Build limpio | PASS en copia aislada: `npm ci --ignore-scripts` y `npm run build:clean`; `final-clean-build.log`. |
| Matriz de navegador | Primera pasada y revalidación separadas, ejecución final en curso. |
| Inspectores Webcraft | Revalidación final por módulos en curso. |
| Supabase RLS/storage reales | NOT RUN: falta proyecto desechable confirmado y dos actores de prueba. |
| Login/email/recuperación reales | NOT RUN: las sesiones de interfaz y los tests SDK son sintéticos. |
| Stripe real/sandbox | NOT RUN: ningún cobro, suscripción ni transacción real. |
| CWV de campo / INP | NOT RUN: Lighthouse local no equivale a datos reales de usuarios. |
| Lectores de pantalla / dispositivo físico / Safari iOS | NOT RUN; WebKit Windows no certifica Safari en iOS. |
| Dominio de producción | PASS para HEAD HTTPS: www y apex terminan en www con 200, CSP y HSTS; dominio verificado en Vercel. No acredita la seguridad del despliegue. |

El primer intento FULL del wrapper de calidad no produjo un informe final:
el JSON npm audit generado por PowerShell tenía UTF-16LE. Se conserva el original
y se normaliza una copia a UTF-8. Las capturas y resultados parciales no se
convierten en PASS. Los módulos finales se ejecutan por separado y conservan sus
informes originales, incluyendo fallos y observaciones inconclusas.

## Entornos

| Entorno | Configuración y límite |
|---|---|
| Trabajo | Rama de la PR; `.env.local` existente identificado por nombres de variables, sin imprimir valores ni usarlo para fixtures de escritura. |
| Revisión | Copia externa con npm ci sin scripts; Supabase sintético de lectura en loopback; datos de ejemplo señalados como tales; pagos desactivados. |
| Integración real | No identificado: RLS, persistencia y servicios de proveedores permanecen NOT RUN. |
| Producción | Dominio verificado, ligado en Vercel al master afectado. Rotación y cierre del incidente pendientes. |

Referencias: [Modern Web Guidance](https://www.npmjs.com/package/modern-web-guidance),
[CSV Injection de OWASP](https://community.owasp.org/attacks/CSV_Injection),
[CSP y localhost en Helmet](https://helmet.js.org/),
[Vercel: API de despliegues](https://vercel.com/docs/rest-api/deployments/create-a-new-deployment).
