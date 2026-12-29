import { approvedOwner, measurementId } from "../lib/analytics-config.ts";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const required = [
  "NEXT_PUBLIC_SUPPORT_CONTACT_EMAIL",
  "NEXT_PUBLIC_LEGAL_CONTACT_EMAIL",
  "NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL",
];
const invalid = required.filter((key) => {
  const email = process.env[key]?.trim() ?? "";
  return !/^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email) || /@example\.(com|org|net)$/i.test(email);
});
if (!approvedOwner()) invalid.push("LEGAL_PUBLICATION_APPROVED / titular, entorno y alias");
if (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID && !measurementId()) invalid.push("NEXT_PUBLIC_GA_MEASUREMENT_ID");
if (process.env.PAYMENTS_ENABLED !== "false" || process.env.STRIPE_LIVE_ENABLED !== "false") invalid.push("PAYMENTS_ENABLED / STRIPE_LIVE_ENABLED");
if (invalid.length) {
  console.error(`Configuración de publicación pendiente: ${invalid.join(", ")}`);
  process.exitCode = 1;
} else {
  console.log("Configuración de publicación presente. Verifica consentimiento, recepción de correo, contratos y autorización de salida.");
}
