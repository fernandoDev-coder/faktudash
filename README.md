# FaktuDash

Aplicacion SaaS con Next.js App Router, TypeScript, Tailwind CSS, Supabase y Stripe para gestionar clientes, facturas y presupuestos.

## Estado

Consulta la [guía de beta privada](docs/beta-profesional.md) para configurar contacto, permisos, textos legales e indexación antes de publicar.

La [guía de FaktuDash V2](docs/faktudash-v2.md) describe la nueva interfaz, los planes de la beta, la migración de cuotas y las pruebas de revisión.

Beta privada/pre-lanzamiento. La aplicacion incluye una arquitectura inicial orientada a VeriFactu y esta en proceso de adaptacion a requisitos fiscales, pero no garantiza cumplimiento completo ni debe presentarse como software certificado u homologado.

## Desarrollo

Usa Node.js 24, como en CI y Vercel. Si usas nvm, ejecuta `nvm install` y `nvm use` antes de instalar dependencias.

```bash
node --test tests/postcss-config.test.mjs
npm ci --ignore-scripts
cp .env.example .env.local
npm run dev
```

Configura `.env.local` con valores propios. No publiques credenciales, correos personales, contrasenas, claves de servicio, secretos de Stripe, secretos SMTP/Resend ni datos de usuarios reales.

## Scripts

```bash
npm run lint
npm test
npm run typecheck
npm run build:clean
npm audit --audit-level=moderate
```

Los scripts administrativos y de seed estan protegidos por variables privadas y guardas de entorno. Ejecutalos solo contra proyectos de desarrollo o test.

## Seguridad

- No hay cuentas privilegiadas hardcodeadas.
- Los roles, planes, acceso vitalicio y campos de billing se gestionan desde base de datos y service role.
- Los usuarios normales no deben poder modificar sus campos de privilegios.
- Los webhooks de Stripe validan firma.
- El repositorio ejecuta lint, tests, build, audit y escaneo de secretos en CI.

La documentacion operativa con detalles de despliegue, rotacion, runbooks, proyectos o procedimientos internos debe mantenerse fuera del repositorio publico o en rutas locales ignoradas por git.
