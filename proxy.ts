import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { shouldUpgradeInsecureRequests } from "@/lib/csp";

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDevelopment = process.env.NODE_ENV === "development";
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    ...(isDevelopment ? ["'unsafe-eval'"] : []),
    "https://js.stripe.com",
  ];
  const contentSecurityPolicy = [
    ["default-src", "'self'"],
    ["base-uri", "'self'"],
    ["form-action", "'self'"],
    ["frame-ancestors", "'none'"],
    ["object-src", "'none'"],
    ["script-src", ...scriptSrc],
    ["style-src", "'self'", "'unsafe-inline'"],
    ["img-src", "'self'", "https:", "data:", "blob:"],
    ["font-src", "'self'", "data:"],
    ["connect-src", "'self'", "https://*.supabase.co", "wss://*.supabase.co", "https://api.stripe.com",
      ...(process.env.VERCEL_ENV === "production" && process.env.APP_ENV === "production" && process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
        ? ["https://*.google-analytics.com", "https://*.analytics.google.com", "https://www.googletagmanager.com"] : [])],
    ["frame-src", "'self'", "https://js.stripe.com", "https://hooks.stripe.com"],
    ...(shouldUpgradeInsecureRequests(request.nextUrl) ? [["upgrade-insecure-requests"]] : []),
  ]
    .map((directive) => directive.join(" "))
    .join("; ")
    .replace(/\s{2,}/g, " ")
    .trim();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", contentSecurityPolicy);

  const response = await updateSession(request, requestHeaders);
  response.headers.set("Content-Security-Policy", contentSecurityPolicy);

  if (process.env.VERCEL_ENV !== "production" || process.env.APP_ENV !== "production" || request.nextUrl.hostname !== "www.faktudash.com") {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|icon.svg|opengraph-image|robots.txt|sitemap.xml).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
