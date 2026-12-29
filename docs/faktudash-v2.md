# FaktuDash V2

FaktuDash ayuda a profesionales y pequeños negocios a preparar facturas y presupuestos. La beta permite explorar la aplicación con datos de ejemplo. Los precios son una propuesta comercial. Solicitar acceso no inicia una suscripción.

## Probar el recorrido sin una cuenta

1. Abre directamente la ruta de pruebas `/demo`. En la demo verás un resumen de facturas recientes. El importe emitido se calcula por separado del importe en borrador. El resumen se limita a las filas mostradas y no mide cobros.
2. En la factura de ejemplo cambia la base de 120,00 € a 100,50 € y el IVA a 10 %. El total debe pasar de 145,20 € a 110,55 €. Añade una línea y prueba a quitarla. **Restablecer ejemplo** recupera los valores iniciales.
3. En **Facturación mensual**, simula los borradores de los dos clientes seleccionados. El total esperado es 363,00 €. Cambiar un importe invalida la simulación anterior.
4. Usa **Salir de la demo** para volver al inicio. El enlace forma parte de la cabecera flexible para mantenerse dentro de sus márgenes en pantallas estrechas.

El editor y el lote de ejemplo funcionan en el navegador. No guardan ni emiten documentos. La demo y el panel reutilizan el [resumen de documentos](../components/recent-documents.tsx). En el área privada, el acceso principal lleva a crear el primer cliente o una factura según los datos disponibles.

## Diseño y accesibilidad

La marca utiliza una F geométrica, verde petróleo, un acento naranja y fondos cálidos. El texto usa las fuentes del sistema. La portada reserva la cursiva para la propuesta principal. Los listados se organizan por filas y divisores. La vista móvil de impresión muestra los importes de cada concepto con sus etiquetas, mientras que en papel se conserva la tabla A4.

- [Estilos globales](../app/globals.css) define los colores semánticos, estados, tipografía, espaciado, foco y reglas de impresión.
- [Estilos de producto](../app/product.css) agrupa cabecera, portada, comparación de planes, acciones y resumen financiero.
- [Diccionario](../lib/i18n.ts) contiene los textos de la portada, planes y resumen en español e inglés.

El tema inicial es claro. Se respeta la selección explícita de tema oscuro. El guardado de borradores en el dispositivo es opcional. Al desmarcarlo cesan las escrituras posteriores. Para eliminar una copia existente utiliza la acción de descartar o borra los datos del sitio. Evita guardar datos personales en equipos compartidos.

## Planes de la beta

| Plan | Precio previsto al mes sin IVA | Clientes | Documentos al mes | Logo, duplicación y CSV de facturas | Lotes |
| --- | ---: | ---: | ---: | --- | --- |
| Gratis | 0 € | 5 | 20 | No | No |
| Pro | 9,99 € | 50 | 100 | Sí | No |
| Premium | 29,99 € | Sin límite comercial | Sin límite comercial | Sí | Sí |

Todos los planes incluyen facturas, presupuestos e impresión A4. Facturas y presupuestos comparten cuota por mes de creación en UTC. Duplicar abre un documento nuevo sin reutilizar el número ni el estado de emisión. Los documentos existentes se conservan al cambiar a un plan inferior.

La [configuración comercial](../lib/plan-limits.ts) alimenta la comparación pública y el área de suscripción. Los controles de servidor comprueban las capacidades del plan. La [migración aditiva](../supabase/migrations/20261228201908_pro_client_capacity.sql) actualiza el límite de clientes de Pro y restringe las escrituras de logos. Al guardar la empresa tras bajar de plan se puede conservar el logo anterior. Las migraciones históricas permanecen intactas.

El límite de Pro en la aplicación presupone la nueva migración. Antes de publicar, contrastar el historial de la base de pruebas y validar allí las cuotas, los cambios de plan y Storage. El código de esta propuesta no aplica SQL remoto ni activa cobros.

## Comprobaciones reproducibles

Usa Node.js 24 en una copia limpia con datos ficticios. El control de PostCSS lee la configuración como texto antes de instalar las dependencias.

```sh
node --test tests/postcss-config.test.mjs
npm ci --ignore-scripts
npm run lint
npm run typecheck
npm test
npm run build:clean
npm audit --audit-level=moderate
npm audit signatures
```

Para comprobar la interfaz, sirve la compilación local con `npm run start -- -H 127.0.0.1 -p 3100`. En otra terminal ejecuta `node scripts/verify-ui.mjs` con `FAKTUDASH_BROWSER_TOOLS` apuntando a una carpeta externa con Playwright instalado y `CHROME_PATH` al ejecutable de Chrome. La prueba comprueba la alternativa si el formulario está apagado e intercepta el envío si está activo. Usa solo variables sintéticas y un entorno aislado. Consulta la [revisión de la beta](beta-profesional.md).

La matriz incluye español e inglés, temas claro y oscuro y anchos de 320, 375, 390, 768, 1024, 1440 y 1920 píxeles. También cubre los límites de la cabecera, los cálculos de IVA, la navegación con teclado, los borradores y las acciones para compartir.

Las pruebas con PostgreSQL embebido cubren límites y conservación de datos. Las integraciones externas de RLS y Storage se omiten cuando no se ha configurado un destino aislado. Requieren dos cuentas sintéticas distintas con acceso a logo para comprobar la propiedad. No usar datos de clientes. Los recorridos con autenticación, MFA, archivos y pagos de prueba requieren validación independiente antes del lanzamiento.

## Mediciones locales

Una pasada móvil por ruta con Lighthouse 13.9.1 sobre la compilación local del rediseño dio los siguientes resultados.

| Ruta | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
| --- | ---: | ---: | ---: | ---: |
| Portada | 66 | 100 | 100 | 100 |
| Precios | 75 | 100 | 100 | 100 |
| Demo | 71 | 100 | 100 | 66 |

La demo conserva `noindex`. El rendimiento móvil quedó por debajo del objetivo de 90. Repetir las mediciones en condiciones controladas y revisar las tareas largas del navegador. La auditoría automática se debe complementar con pruebas manuales de accesibilidad.
