import type { MetadataRoute } from "next";
import { getAbsoluteUrl } from "@/lib/site-url";
import { production } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  if (!production) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*", allow: "/",
      disallow: [
        "/admin/", "/api/", "/auth/", "/budgets", "/clients", "/communities",
        "/dashboard", "/expenses", "/invoices", "/settings", "/welcome",
      ],
    },
    sitemap: getAbsoluteUrl("/sitemap.xml"),
  };
}
