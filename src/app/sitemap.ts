import type { MetadataRoute } from "next";
import { allPaths } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return allPaths().map((p) => ({
    url: `${SITE_URL}${p}`,
    changeFrequency: p === "/" ? "weekly" : "monthly",
    priority: p === "/" ? 1 : p.split("/").length <= 3 ? 0.8 : 0.6,
  }));
}
