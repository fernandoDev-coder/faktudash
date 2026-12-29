import type { MetadataRoute } from "next";
import { getAbsoluteUrl } from "@/lib/site-url";
import { production } from "@/lib/seo";

const publicRoutes = [{ path: "/" }, { path: "/pricing" }, { path: "/support" }, { path: "/contact" }];

export default function sitemap(): MetadataRoute.Sitemap {
  return production ? publicRoutes.map(({ path }) => ({ url: getAbsoluteUrl(path) })) : [];
}
