import { indexableLegalPaths } from "@/lib/legal-indexing";
import type { MetadataRoute } from "next";
import { getAbsoluteUrl } from "@/lib/site-url";

const publicRoutes = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/pricing", priority: 0.8, changeFrequency: "monthly" },
  { path: "/contact", priority: 0.6, changeFrequency: "monthly" },
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const legal = indexableLegalPaths().map(path => ({ path, priority: 0.3, changeFrequency: "yearly" as const }));
  return [...publicRoutes, ...legal].map((route) => ({
    url: getAbsoluteUrl(route.path),
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
