import type { MetadataRoute } from "next";
import { allIncidents } from "@/lib/content";
import { allPatterns } from "@/lib/patterns";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/patterns`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE}/timeline`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/subscribe`, changeFrequency: "yearly", priority: 0.3 },
    ...allPatterns().map((p) => ({ url: `${SITE}/patterns/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...allIncidents().map((i) => ({ url: `${SITE}/incidents/${i.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
