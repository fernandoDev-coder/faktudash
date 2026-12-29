# Google Search Console · FaktuDash

Auditoría del 29 de diciembre de 2026 sobre www.faktudash.com y la PR #25. El informe facilitado por el titular indica sitemap correcto, última lectura el 28 de diciembre y siete páginas descubiertas. No se consultó la propiedad privada de Search Console ni se enviaron solicitudes de indexación. Las observaciones de producción proceden de GET anónimos de solo lectura, sin cookies de cuenta ni envíos de formularios.

## Resultado por incidencia

| Ruta | Producción observada | Decisión en la PR |
|---|---|---|
| /& | HTTP 404. No figura en sitemap | Conservar 404 sin redirección. No existe un contenido equivalente |
| /favicon.ico | HTTP 404 con HTML. /icon.svg devuelve 200 con image/svg+xml | Restaurar un ICO real de la marca V2 en app/favicon.ico. Mantener el SVG accesible |
| /dashboard | HTTP 200 inicial de Next, noindex y nofollow, redirección de sesión a /login en la respuesta transmitida | Mantener requireUser y comprobación MFA, noindex y exclusión del sitemap. Comprobar destinos privados anónimos |
| /pricing | Descubierta sin indexar. HTTP 200, canonical propio, index y follow | Primera prioridad. Título y descripción específicos, comparación, cómputo de cuotas y enlace directo a contacto |
| /contact | Descubierta sin indexar. HTTP 200, canonical propio, index y follow | Segunda prioridad. Orientación para solicitar acceso y pedir soporte, precauciones de privacidad, enlace a planes y canonical sin parámetros. Verificar el canal de respuesta antes de promoverla |
| /legal/aviso-legal, /legal/cookies, /legal/privacidad | Descubiertas sin indexar. Las tres devuelven 200, canonical propio, index y follow | Borradores excluidos. Revisión por página tras completar, aprobar y autorizar explícitamente su indexación |
| /opengraph-image | Rastreada sin indexar. HTTP 200, image/png | Conservar como imagen social. No incluir en el sitemap de páginas ni pedir su indexación como HTML |

También se revisaron la portada y /legal/terminos. Ambas respondieron 200. Las siete páginas del sitemap actual tenían título, descripción, canonical propio y enlaces a planes y contacto. En producción, el valor de og:url en las páginas interiores apuntaba a la portada. La rama lo genera por página. Nada de lo observado identifica el motivo interno por el que Google aún no ha indexado una URL. El [informe de indexación](https://support.google.com/webmasters/answer/7440203?hl=es) distingue el descubrimiento del rastreo y de la inclusión efectiva.

### Investigación de /&

Se buscaron rutas literales, codificadas y entidades HTML en la rama, master y el historial de Git disponible. Se resolvieron las referencias de navegación, recursos y formularios de las siete páginas de producción. No se encontró un enlace que genere /&. En la propia respuesta 404 el enlace de salto #main-content se resuelve en la misma URL por ser un fragmento local. No explica cómo se descubrió la dirección.

Como prevención, las solicitudes de plan de la portada, precios y facturación privada comparten un generador basado en URLSearchParams. Un separador de parámetros como el de /contact?reason=access&plan=pro no debe eliminarse. El test detecta destinos que comienzan por /& o /%26 y comprueba la ruta de cada plan. Se mantiene la respuesta [404 para una dirección inexistente](https://developers.google.com/search/docs/crawling-indexing/http-network-errors).

Para cerrar el origen, consultar **Inspección de URLs → versión indexada → Descubrimiento → Página de referencia** para https://www.faktudash.com/&. La [prueba en tiempo real no ofrece el historial de enlaces](https://support.google.com/webmasters/answer/9012289?hl=es). Si se identifica una referencia interna, corregirla en origen. Si es externa, valorar pedir su corrección. Si no consta referencia, mantener el 404. No registrar IP, sesiones ni consultas con datos personales.

### Favicon y rastreo

El historial muestra que c17db20 eliminó el ICO durante el cambio de marca. El fichero restaurado contiene fotogramas cuadrados de 16, 32, 48, 96 y 192 píxeles derivados del SVG del proyecto. Next.js publica el recurso en la raíz y genera un enlace rel="icon" con una consulta para el caché. Se prueban tanto la ruta directa como el enlace generado. Las [directrices de Google](https://developers.google.com/search/docs/appearance/favicon-in-search) requieren que la portada y el icono puedan rastrearse. La configuración pública permite ambos. La autenticación de las previews impide usarlas como evidencia de acceso desde Google.

### Sitemap, robots e información legal

El [sitemap de producción](https://www.faktudash.com/sitemap.xml) vigente incluye portada, planes, contacto y cuatro páginas legales. La versión propuesta comparte con los metadatos una lista de cuatro destinos públicos por defecto, /, /pricing, /contact y /support. No se incluye la demo, rutas de cuenta, administración, archivos gráficos, consultas ni borradores legales. Google [ignora priority y changefreq](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap). Se priorizan enlaces internos directos y contenido específico.

La rama requiere VERCEL_ENV=production y APP_ENV=production. Confirmar ambos en Production antes de desplegar para evitar un bloqueo accidental. Fuera de producción el sitemap está vacío y robots.txt desautoriza el rastreo. Los hosts distintos de www reciben además X-Robots-Tag de exclusión para las páginas. En producción, robots.txt permite los recursos y páginas comerciales y mantiene exclusiones de rastreo de áreas internas. No se usa robots.txt como control de acceso. Una URL bloqueada para rastreo puede impedir que Google lea [noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing). El control de identidad y permisos permanece en servidor.

Antes de indexar cada texto legal, revisar identidad y canal profesional operativo, plazos, proveedores, bases, transferencias y coherencia de las traducciones. Confirmar si se autoriza que los datos del titular puedan aparecer en resultados. Aplicar primero la [revisión de identidad](revision-legal.md). La aprobación genérica no basta para publicar o indexar. La variable de servidor LEGAL_INDEXABLE_PATHS se deja vacía. Tras revisión y autorización, introducir solo las rutas exactas aprobadas, separadas por comas. Se admiten /legal/aviso-legal, /legal/privacidad, /legal/cookies y /legal/terminos. Se excluyen /legal/beta y /legal/encargo. Reconstruir sitemap y páginas en el mismo despliegue. Una retirada requiere quitar la ruta y reconstruir. El cambio no purga resultados antiguos instantáneamente.

## Regresión y validación posterior

1. Ejecutar npm test. Las pruebas nuevas comprueban las dimensiones del ICO y las combinaciones de autorización legal, incluidos intentos de añadir rutas privadas.
2. En un entorno local aislado y sin datos reales, compilar y ejecutar node scripts/verify-indexing.mjs. CI lo ejecuta tras el build. Para simular la variante pública, compilar con APP_ENV y VERCEL_ENV en production, sin aprobación legal, y ejecutar node scripts/verify-indexing.mjs --public-build. El servidor temporal escucha solo en loopback. Las cabeceras locales deben conservar noindex incluso al simular metadatos públicos.
3. Tras un despliegue futuro autorizado, repetir GET en www para favicon, icono enlazado, planes, contacto, sitemap, robots, imagen social y /&. Confirmar que no hay noindex HTTP ni HTML en las páginas comerciales, que los enlaces son rastreables y que la versión anónima del área privada sigue requiriendo inicio de sesión.
4. Inspeccionar primero /pricing y después /contact en la propiedad verificada. Comparar URL canónica declarada y elegida por Google cuando esté disponible. Solicitar un nuevo rastreo tras cambios públicos útiles y verificar la portada por el favicon. No solicitar rastreo de previews, panel, datos de clientes, 404 ni recurso Open Graph como página. Consultar de nuevo el informe tras la siguiente lectura del sitemap. [Solicitar rastreo no garantiza indexación](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl).

Los siguientes controles quedan pendientes de publicación autorizada y del acceso a la propiedad privada de Google. No hay confirmación de recuperación del favicon en www, de la URL de referencia original, de qué canonical eligió Google ni de un cambio de estado en su índice.

## Evidencia local de la revisión

Ambas compilaciones y los dos modos del verificador HTTP se ejecutaron con éxito. HTTP 200 para ICO directo y enlazado, SVG, PNG y páginas comerciales, 404 para /&, cinco destinos privados con noindex y redirección de sesión. Se comprobaron los cuatro destinos del sitemap simulado y la lista vacía en la variante no pública. Las pruebas unitarias y de integración local dieron 73 éxitos y 3 omisiones de Supabase remoto por falta de un destino de ensayo verificado. TypeScript y ESLint superados. Playwright cubrió 130 combinaciones en Chromium y 20 en cada uno de Firefox y WebKit. Se revisaron 37 destinos internos y se ejecutaron 52 análisis axe sin infracciones en las reglas evaluadas. La entrega de correo y la etiqueta real de Google continúan sin probar.
