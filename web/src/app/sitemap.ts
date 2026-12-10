import type { MetadataRoute } from "next";
import { allIncidents } from "@/lib/content";
import { allPatterns } from "@/lib/patterns";
import { SITE } from "@/lib/site";
import { allCompanies } from "@/lib/companies";
import { allTech, allYears } from "@/lib/collections";
import { COMPARISONS } from "@/lib/compare";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/patterns`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE}/timeline`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/subscribe`, changeFrequency: "yearly", priority: 0.3 },
    ...allPatterns().map((p) => ({ url: `${SITE}/patterns/${p.slug}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    { url: `${SITE}/companies`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/lessons`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE}/on-this-day`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/quiz`, changeFrequency: "monthly", priority: 0.6 },
    ...COMPARISONS.map((c) => ({ url: `${SITE}/compare/${c.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${SITE}/years`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${SITE}/tech`, changeFrequency: "weekly", priority: 0.6 },
    ...allYears().map((y) => ({ url: `${SITE}/years/${y.year}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...allTech().map((t) => ({ url: `${SITE}/tech/${t.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })),
    ...allCompanies().map((c) => ({ url: `${SITE}/companies/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...allIncidents().map((i) => ({
      url: `${SITE}/incidents/${i.slug}`,
      lastModified: i.published ?? undefined,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
