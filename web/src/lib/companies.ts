import { allIncidents, type Incident } from "@/lib/content";
import { patternName } from "@/lib/patterns";

export type Company = {
  slug: string;
  name: string;
  incidents: Incident[];
  firstYear: number;
  lastYear: number;
  /** Patterns this company hit, most frequent first. */
  patterns: Array<{ slug: string; name: string; count: number }>;
  kinds: Array<{ kind: string; count: number }>;
  longest: Incident | null;
};

export function companySlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const companyHref = (name: string) => `/companies/${companySlug(name)}`;

let cache: Company[] | null = null;

/** Every company in the archive, most incidents first. */
export function allCompanies(): Company[] {
  if (cache) return cache;
  const by = new Map<string, Incident[]>();
  for (const i of allIncidents()) {
    if (!by.has(i.company)) by.set(i.company, []);
    by.get(i.company)!.push(i);
  }
  cache = [...by.entries()]
    .map(([name, list]) => {
      const incidents = [...list].sort((a, b) => b.date.localeCompare(a.date));
      const years = incidents.map((i) => i.year);
      const pc = new Map<string, number>();
      const kc = new Map<string, number>();
      for (const i of incidents) {
        for (const t of i.topics) pc.set(t, (pc.get(t) ?? 0) + 1);
        kc.set(i.kind, (kc.get(i.kind) ?? 0) + 1);
      }
      const timed = incidents.filter((i) => (i.durationMin ?? 0) > 0);
      return {
        slug: companySlug(name),
        name,
        incidents,
        firstYear: Math.min(...years),
        lastYear: Math.max(...years),
        patterns: [...pc.entries()]
          .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
          .map(([slug, count]) => ({ slug, name: patternName(slug), count })),
        kinds: [...kc.entries()].sort((a, b) => b[1] - a[1]).map(([kind, count]) => ({ kind, count })),
        longest: [...timed].sort((a, b) => (b.durationMin ?? 0) - (a.durationMin ?? 0))[0] ?? null,
      };
    })
    .sort((a, b) => b.incidents.length - a.incidents.length || a.name.localeCompare(b.name));
  return cache;
}

export const companyBySlug = (slug: string) => allCompanies().find((c) => c.slug === slug);
