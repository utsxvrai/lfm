import type { MetadataRoute } from "next";
import { allIncidents } from "@/lib/content";
import { allPatterns } from "@/lib/patterns";
import { SITE } from "@/lib/site";
import { allCompanies } from "@/lib/companies";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/patterns`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE}/timeline`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/subscribe`, changeFrequency: "yearly", priority: 0.3 },
    ...allPatterns().map((p) => ({ url: `${SITE}/patterns/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: `${SITE}/companies`, changeFrequency: "weekly", priority: 0.7 },
    ...allCompanies().map((c) => ({ url: `${SITE}/companies/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...allIncidents().map((i) => ({
      url: `${SITE}/incidents/${i.slug}`,
      lastModified: i.published ?? undefined,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
