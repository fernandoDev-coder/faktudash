import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const env = process.env;
const required = ["LEGAL_OWNER_NAME", "LEGAL_OWNER_TYPE", "LEGAL_TAX_ID", "LEGAL_ADDRESS",
  "CONTACT_TO_EMAIL", "CONTACT_FROM_EMAIL", "EMAIL_API_KEY", "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"];
const missing = required.filter(key => !env[key]?.trim());
const expected = {
  BETA_MODE: "true", PAYMENTS_ENABLED: "false", STRIPE_LIVE_ENABLED: "false",
  LEGAL_PUBLICATION_APPROVED: "true", CONTACT_ENABLED: "true",
  APP_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://www.faktudash.com",
};
for (const [key, value] of Object.entries(expected)) if (env[key] !== value) missing.push(key);
const verified = env.VERIFIED_CONTACT_CHANNELS?.split(",").map(key => key.trim());
if (!["contact", "privacy", "support", "legal"].every(key => verified?.includes(key))) missing.push("VERIFIED_CONTACT_CHANNELS");
if (env.NEXT_PUBLIC_GA_MEASUREMENT_ID && !/^G-[A-Z0-9]{10}$/.test(env.NEXT_PUBLIC_GA_MEASUREMENT_ID)) missing.push("NEXT_PUBLIC_GA_MEASUREMENT_ID");
if (missing.length) {
  console.error("Revisar antes del lanzamiento → " + missing.join(", "));
  process.exitCode = 1;
} else {
  console.log("Configuración presente. Verifica las entregas, el cierre de altas en Auth y las aprobaciones por separado.");
}
