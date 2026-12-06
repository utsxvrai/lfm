import { allIncidents, type Incident } from "@/lib/content";

const newestFirst = (a: Incident, b: Incident) => b.date.localeCompare(a.date);

/* ------------------------------------------------------------------ years */

export function allYears(): Array<{ year: number; incidents: Incident[] }> {
  const by = new Map<number, Incident[]>();
  for (const i of allIncidents()) {
    if (!by.has(i.year)) by.set(i.year, []);
    by.get(i.year)!.push(i);
  }
  return [...by.entries()].sort((a, b) => b[0] - a[0]).map(([year, list]) => ({ year, incidents: list.sort(newestFirst) }));
}

export const yearData = (year: number) => allYears().find((y) => y.year === year);

/* ------------------------------------------------------------------- tech */

/** Stack tags become pages once this many incidents share them. */
const MIN_TECH = 4;

/** Display names for stack tags that aren't just capitalised words. */
const TECH_NAME: Record<string, string> = {
  aws: "AWS",
  bgp: "BGP",
  dns: "DNS",
  ec2: "EC2",
  ebs: "EBS",
  s3: "S3",
  rds: "RDS",
  gcp: "Google Cloud",
  tls: "TLS",
  mysql: "MySQL",
  oauth: "OAuth",
  mfa: "MFA",
  pki: "PKI",
  cdn: "CDN",
  sql: "SQL",
  npm: "npm",
  go: "Go",
  "azure-storage": "Azure Storage",
  "load-balancing": "Load balancing",
  gmail: "Gmail",
  web: "Web apps",
};

export const techName = (slug: string) =>
  TECH_NAME[slug] ?? slug.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());

export function allTech(): Array<{ slug: string; name: string; incidents: Incident[] }> {
  const by = new Map<string, Incident[]>();
  for (const i of allIncidents()) {
    for (const t of new Set(i.stack.map((s) => s.toLowerCase()))) {
      if (!by.has(t)) by.set(t, []);
      by.get(t)!.push(i);
    }
  }
  return [...by.entries()]
    .filter(([, list]) => list.length >= MIN_TECH)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([slug, list]) => ({ slug, name: techName(slug), incidents: list.sort(newestFirst) }));
}

export const techBySlug = (slug: string) => allTech().find((t) => t.slug === slug);
