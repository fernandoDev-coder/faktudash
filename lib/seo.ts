import type { Metadata } from "next";
import { approvedLegalPaths } from "./indexing";
import { publicOwner } from "./legal";
import { getLocale } from "./i18n";
import { getAbsoluteUrl } from "./site-url";

export const production = process.env.VERCEL_ENV === "production" && process.env.APP_ENV === "production";

const pages = {
  "/": [
    ["Programa de facturación para autónomos", "Gestiona clientes, crea facturas y presupuestos online y prepara borradores mensuales para tu pequeño negocio con FaktuDash."],
    ["Invoicing software for freelancers", "Manage clients, create invoices and quotes online and prepare monthly drafts for your small business with FaktuDash."],
  ],
  "/pricing": [
    ["Planes y precios de lanzamiento", "Compara Gratis, Pro y Premium por clientes, documentos, logo, exportación CSV y facturación mensual en lote."],
    ["Plans and launch pricing", "Compare Free, Pro and Premium by client limits, documents, custom logo, CSV export and monthly batches."],
  ],
  "/support": [
    ["Ayuda para facturas y presupuestos", "Resuelve dudas sobre acceso, clientes, presupuestos, facturación mensual y exportación de facturas."],
    ["Invoice and quote support", "Get help with access, clients, quotes, monthly invoicing and invoice exports."],
  ],
  "/contact": [
    ["Contacto y solicitud de acceso", "Solicita una invitación a FaktuDash o consulta al equipo sobre soporte técnico, privacidad y gestión de tu cuenta."],
    ["Contact and access requests", "Request an invitation to FaktuDash or ask about support, privacy and account management."],
  ],
} as const;

export function indexablePaths(): string[] {
  if (!production) return [];
  const legal = approvedLegalPaths(production, Boolean(publicOwner()), process.env.LEGAL_INDEXABLE_PATHS);
  return [...Object.keys(pages), ...legal];
}

export async function publicMetadata(path: keyof typeof pages | `/legal/${string}`, legal?: [string, string]): Promise<Metadata> {
  const es = await getLocale() === "es";
  const [title, description] = legal ?? pages[path as keyof typeof pages][es ? 0 : 1];
  const images = [getAbsoluteUrl("/opengraph-image")];
  const url = getAbsoluteUrl(path);
  return {
    title: path === "/" ? title + " | FaktuDash" : title, description, alternates: { canonical: url },
    robots: { index: indexablePaths().includes(path), follow: production },
    openGraph: { type: "website", siteName: "FaktuDash", title, description, url, images, locale: es ? "es_ES" : "en_GB" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export function measurementId() {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  return production && id && /^G-[A-Z0-9]{10}$/.test(id) ? id : null;
}
