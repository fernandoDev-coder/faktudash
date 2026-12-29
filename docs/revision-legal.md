# FaktuDash · Revisión de los borradores legales

**Pendiente de revisión y autorización.** El titular es una persona física. La beta gratuita no genera ingresos. FaktuDash es la denominación del proyecto. No se atribuyen una sociedad, registro mercantil ni datos fiscales al proyecto. Los precios previstos no generan una suscripción. Los pagos deben permanecer desactivados.

## Decisiones necesarias

1. **Identidad y contacto.** Antes de recabar datos hay que identificar al responsable e informar de cómo contactarlo, también durante una beta gratuita. Falta validar el nombre y la información por finalidad, bases, destinatarios, encargos, transferencias, conservación, derechos y reclamación. Los alias profesionales no sustituyen al responsable. Véanse el [artículo 13 del RGPD](https://www.boe.es/buscar/doc.php?id=DOUE-L-2016-80807) y el [artículo 11 de la LOPDGDD](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673#a11). Revisar los tratamientos ya existentes sin esperar a una futura venta.
2. **NIF y domicilio.** Valorar con asesoramiento jurídico si el servicio supone ya una actividad económica para su titular, considerando la finalidad, los precios anunciados, la captación de solicitudes y cualquier beneficio indirecto. La gratuidad por sí sola no determina la respuesta. Si resulta aplicable el [artículo 10 de la LSSI, en relación con su anexo a)](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758#a10), exige datos identificativos, NIF, residencia o domicilio y, en su defecto, dirección de un establecimiento permanente en España, además de contacto directo y efectivo. Confirmar por separado qué información se exige en el caso concreto y en qué momento. No presumir que un buzón sustituye al domicilio. No pedir copias de documentos.
3. **Comercialización futura.** Repetir la valoración antes de ofrecer contratación o cambiar la finalidad. Revisar alta y obligaciones fiscales y de Seguridad Social según las circunstancias, identidad, precios e impuestos, condiciones de contratación, derechos de consumidores si corresponden, protección de datos y alojamiento. Exigir aceptación expresa de las nuevas condiciones. Sin conversión automática a pago.
4. **Cookies y medición.** Validar el inventario real, proveedores y transferencias, el aviso previo y la capacidad de acreditar una elección libre y revocable. La confirmación del administrador en Google no equivale al permiso del visitante. El rechazo no limita el servicio. Ver la [guía de cookies de la AEPD](https://www.aepd.es/guias/guia-cookies.pdf) y la [revisión de Analytics](analytics.md).

## Canales propuestos

| Uso | Dirección profesional |
| --- | --- |
| Aviso legal y reclamaciones | legal@faktudash.com |
| Privacidad, derechos y cookies | privacidad@faktudash.com |
| Ayuda y cierre de cuenta | soporte@faktudash.com |
| Consultas generales | contacto@faktudash.com |

La tabla no acredita recepción. Confirmar cada canal antes de habilitarlo en la web. No exponer el buzón de destino. No usar datos de clientes en las pruebas.

## Controles de publicación

- Mantener `LEGAL_PUBLICATION_APPROVED=false`, `LEGAL_NIF_REVIEW=pending`, `LEGAL_ADDRESS_REVIEW=pending` y `LEGAL_INDEXABLE_PATHS` vacío. No introducir el DNI, NIF, domicilio o datos registrales en este proyecto ni en Vercel. El código ignora los antiguos valores incluso si persisten.
- Solo una determinación documentada de que un dato no debe publicarse permite registrar `not_required` para ese dato. Un resultado obligatorio, pendiente, ausente o desconocido bloquea esta versión. Si algún dato resulta exigible, detener la salida hasta determinar el mínimo legal, obtener autorización expresa y revisar una implementación específica. No sustituir la decisión por una aprobación genérica.
- El único campo personal que la versión incluye tras superar ambos controles es el nombre previamente autorizado en `LEGAL_OWNER_NAME`, gestionado únicamente en el servidor. La aprobación permite que aparezca en HTML. No guardar su valor en Git ni en registros. La indexación de cada texto exige otra autorización. La exclusión de buscadores no es un control de confidencialidad.
- Reproducir en una copia aislada con datos sintéticos según [las pruebas de consentimiento](analytics.md). Tras compilar, ejecutar `node scripts/verify-legal.mjs` en la misma configuración local. Comprueba en ambos idiomas que una aprobación general con revisión pendiente excluye los datos personales, las etiquetas y la indexación de borradores. El verificador de lanzamiento debe fallar mientras haya decisiones pendientes. No se envían correos ni se consulta el panel privado de Google.
