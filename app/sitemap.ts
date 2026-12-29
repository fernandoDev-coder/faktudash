import type { MetadataRoute } from "next";
import { getAbsoluteUrl } from "@/lib/site-url";
import { indexablePaths } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return indexablePaths().map(path => ({ url: getAbsoluteUrl(path) }));
}
