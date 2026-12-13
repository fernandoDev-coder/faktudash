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

Gitleaks examinó el código versionado y las 75 revisiones alcanzables con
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
Se retira `getConfiguredSuperAdminEmails`, sin consumidores de ejecución directos,
dinámicos o en scripts; el test estático comprueba su ausencia. Su export vacío tampoco aparecía en el bundle
compilado. TypeScript comprueba imports y parámetros sin uso.
Las decisiones visuales se recogen en `DESIGN.md`.

## Verificación y límites

PASS significa ejecutado con las aserciones indicadas; FAIL conserva un resultado
observado; NOT RUN identifica lo no completado. Los informes originales y las revalidaciones se conservan por separado.
El inventario con hashes está en `audit-evidence-2026-12-13.json`.

| Comprobación | Estado y evidencia |
|---|---|
| PostCSS, comparación exacta como texto | PASS antes de instalar/compilar. |
| `npm audit` | PASS, 0 avisos; `npm-audit-normalized.json`. |
| Secretos, fuentes e historial | PASS para las reglas de Gitleaks; `gitleaks-source.json`, `gitleaks-all-refs-final.json`. |
| Pruebas Node | PASS: 46 de 49; 3 RLS omitidas; `tests-final-04.log`. |
| Lint y TypeScript | PASS para la implementación revisada; `lint-final-04.log`, `typecheck-final-02.log` y comprobación de símbolos sin uso. |
| Build limpio | PASS en copia aislada: `npm ci --ignore-scripts` y `npm run build:clean`; `final-clean-build-04.log`. |
| Matriz de navegador | 504 combinaciones de pantalla/ancho/motor ejecutadas; detalle y revalidaciones abajo. |
| Inspectores Webcraft | Ocho módulos ejecutados por tandas; se conservan FAIL y NOT RUN. No hay un PASS global. |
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

## Cierre de verificación de interfaz

Se probaron 24 rutas privadas y de acceso en los siete anchos solicitados y los tres motores: 504 combinaciones. La primera pasada final conserva 484 PASS y 20 FAIL: 12 observaciones de contraste y 8 de precargas en WebKit. Los reintentos iniciales que fallaron por sincronización del harness se conservan y no cuentan como pruebas superadas.

La revalidación de facturación, administración, precios y demo a 390/640/1440 produjo 41 PASS y 4 FAIL en 45 casos. Axe no encontró violaciones en esas 36 comprobaciones de página; los cuatro FAIL son errores de precarga en WebKit, incluyendo los tres alias heredados de comunidades. La navegación llegó al destino y el contenido se mostró. El diagnóstico reproduce mensajes de acceso al cancelar precargas también sin interceptar peticiones; no se atribuyen exclusivamente al harness ni se relajan CSP/CORS para ocultarlos. Se conserva `diagnose-last.json`. Hay un [incidente comparable de Playwright/WebKit](https://github.com/microsoft/playwright/issues/42823), que no demuestra por sí solo la causa de FaktuDash.

Se reprodujo desbordamiento con nombres y números sin espacios muy largos. Se corrigieron los mínimos de tarjetas y el ajuste de texto de dashboard, clientes, facturas y presupuestos. Las 84 combinaciones de contenido largo pasan en los siete anchos y los tres motores. El scroll horizontal de las tablas permanece local y con acceso por teclado.

Se ejecutaron estados vacíos, fallo sintético de upstream, almacenamiento bloqueado, recuperación explícita de dos líneas de factura, menú móvil/Escape/retorno de foco y acceso anónimo a páginas privadas. Los transportes y sesiones eran sintéticos y rechazaban escrituras: no prueban persistencia, permisos reales ni email.

La prueba de impresión encontró herramientas flotantes visibles por la prioridad de su CSS fuera de las capas de Tailwind. Se corrigió la regla de impresión; 6/6 comprobaciones pasan en Chromium, Firefox y WebKit, incluida la paleta abierta y el retorno a pantalla. Se generó un PDF A4 con datos ficticios. El primer detector de A4 confundió la normalización CSS a minúsculas; ese fallo de harness también se conserva. La prueba adicional de CSS zoom al 200% dejó una señal de desbordamiento en Firefox: no equivale a zoom real del navegador y no se marca superada. Zoom real y tecnología de asistencia quedan NOT RUN.

El smoke final de 13 rutas públicas (incluido 404 esperado y los formularios GET de acceso) pasa 39/39: estado HTTP, ausencia de pageerror durante la ventana observada e imágenes decodificadas, con contexto nuevo por ruta. No se enviaron formularios. Se revisaron visualmente las capturas de portada, precios, acceso, dashboard móvil, editor de factura y documento móvil/escritorio; se preservan Geist, marca y paleta.

## Inspectores y rendimiento

Webcraft Core: 1735 PASS, 28 FAIL, 139 NOT RUN y 326 NOT APPLICABLE. Se conservan 15 fallos de anclas de demo, 5 señales de la palabra «próximamente» en precios y 8 observaciones de recursos/runtime. Se repararon las anclas; el texto de disponibilidad futura se conserva porque describe honestamente el estado de los planes. Las observaciones de cancelación de recursos no se reescriben como PASS.

Revalidación automatizada de portada/precios/demo: 126 PASS, 0 FAIL, 36 NOT RUN (destinos no recorridos por el límite de profundidad) y 65 NOT APPLICABLE. Accesibilidad pública: 33 PASS/0 FAIL/3 NOT RUN a 390 y lo mismo a 1440, en los tres motores. Los inconclusos son contraste del 404 sobre fondos complejos; no se certifica WCAG.

El barrido de fuentes del inspector fue incompleto por sus límites; se complementó con inventario de archivos versionados, revisión del diff, búsqueda estática y Gitleaks de fuentes e historial. Ninguna de esas técnicas demuestra ausencia total de malware.

Lighthouse inicial con auditorías concurrentes: 22 PASS y 8 FAIL de presupuesto. Repetición posterior sin otras auditorías de navegador, dos muestras por ruta/dispositivo: {"PASS":33,"FAIL":3,"NOT RUN":0,"NOT APPLICABLE":0}. Véanse métricas por ruta en el JSON de evidencias.

Persisten presupuestos de rendimiento incumplidos. Se registran como riesgo abierto; no se afirma haber superado Core Web Vitals.

| Ruta | Dispositivo simulado | LCP (ms) | CLS | TBT (ms) |
|---|---|---:|---:|---:|
| `/` | Móvil | 1263 | 0 | 4610 |
| `/` | Escritorio | 347 | 0 | 315 |
| `/pricing` | Móvil | 1215 | 0 | 1097 |
| `/pricing` | Escritorio | 337 | 0 | 35 |
| `/demo` | Móvil | 1224 | 0 | 184 |
| `/demo` | Escritorio | 341 | 0 | 15 |

Se muestran las medianas superiores que calcula el inspector con dos muestras.
TBT de portada móvil varió entre 1061 y 4610 ms; precios móvil, entre 185 y
1097 ms. Los límites son LCP 2500 ms, CLS 0,1 y TBT 200 ms. Queda abierta la
investigación de bloqueo del hilo principal en portada/precios y una medición
en infraestructura estable. No existe una comparación de rendimiento antes/después
con condiciones equivalentes; no se atribuye una mejora cuantificada a los cambios.

## Entrega y controles pendientes

Implementación subida en `02bf728` y `8b23987`; la corrección final de impresión y este informe se entregan en un commit posterior. El diff de código y lockfile se revisó completo. El repositorio conserva un bundle anterior fuera del árbol de trabajo.

GitHub CI pasó en las revisiones publicadas de implementación (runs 49129476720 y 49131600994). Vercel generó previews READY para ambos commits; la segunda responde HTTP 200 con contenido FaktuDash. La evidencia de la canalización verifica PostCSS como datos antes de instalar, `npm ci --ignore-scripts` y descarte explícito de `.next` antes de cargar Next.js. Vercel restauró una caché previa: se reemplazaron las dependencias y se eliminó la caché de compilación restaurada; no se afirma que la plataforma no la descargara.

El gate automatizado queda NOT RUN / review-required por evidencia manual pendiente y observaciones inconclusas del barrido. La decisión de publicación es BLOQUEADA: faltan rotación/revocación documentadas, RLS/storage en Supabase desechable y pruebas Stripe sandbox/concurrencia. Vercel devuelve 403 al inventario de variables; no se intentó eludir ese permiso ni se usaron las credenciales locales para ejecutar fixtures reales.

No se integró en master ni se promovió un despliegue a producción. Master sigue afectado por el cargador documentado. El dominio y sus cabeceras están comprobados, lo cual no cierra el incidente. El acceso real, emails, configuración del proveedor, atomicidad fiscal, orden/concurrencia de eventos y datos CWV de campo requieren una fase de integración aislada. No se ha modificado la lógica fiscal ni se atribuye cumplimiento VeriFactu.

Los informes, capturas, PDF ficticio, configuraciones de prueba y logs están en `C:/Users/fercu/.codex/audits/faktudash-20261213`; no se suben sesiones, archivos de entorno ni binarios de herramientas al repositorio.
