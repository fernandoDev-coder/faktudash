# FaktuDash: continuidad visual y uso móvil

Revisión del 13 de diciembre de 2026, modos AUDIT y MODERNIZE de Webcraft Guard.

## Producto y audiencia

Autónomos y pequeños negocios que mantienen clientes recurrentes y preparan
facturas, presupuestos y documentación mensual. El recorrido principal conserva
clientes → documento en borrador → revisión → emisión explícita → impresión.
La portada y los precios describen una beta; no se añade ninguna certificación
fiscal ni promesa de cumplimiento VeriFactu.

Fuentes: código y contenido existente en `app`, `lib/i18n.ts` y producción
`https://www.faktudash.com`, consultados el 13 de diciembre. Los importes,
funciones y condiciones comerciales existentes se conservan; esta revisión
técnica no supone una validación comercial o legal.

## Decisión

Se consideraron dos composiciones: continuar el panel operativo con la factura
como referencia visual, o reorganizarlo alrededor de un calendario de cierres
mensuales. Se elige la primera: permite mejorar las tareas existentes sin
introducir nuevos conceptos, rutas ni expectativas de automatización.

Identidad: clara, sobria y práctica. Evitar ruido decorativo, lenguaje de
certificación y métricas inventadas. Se conservan el logo propio, Geist y los
colores actuales: azul `#1d4ed8`, azul oscuro `#1e40af`, superficie `#ffffff`,
fondo `#f8fafc`, texto `#18181b` y color secundario `#52525b`.
La factura de la portada gana una regla azul; títulos y cifras mantienen
jerarquía y lectura. No se cambia el sistema por una biblioteca nueva.

## Comportamiento

- Tablas con scroll local identificable y acceso por teclado; formularios y
  navegación adaptados al espacio disponible. Los documentos conservan A4 al imprimir.
- Navegación activa visible y anunciada; enlace para saltar al contenido.
- Paleta de comandos con diálogo nativo, foco contenido, cierre visible y Escape.
- Borradores separados por usuario. Recuperación explícita para evitar que un
  borrador antiguo sustituya datos recientes del servidor. Datos corruptos
  conservados hasta que el usuario decida descartarlos.
- Movimiento reducido, foco visible, contraste y controles táctiles verificables.

La revisión usa datos sintéticos. Las capturas, resultados y límites efectivos
de la verificación se documentan en `docs/audit-modernize-2026-12-13.md`.
