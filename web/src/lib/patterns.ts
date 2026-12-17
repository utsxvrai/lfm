import { allIncidents, type Incident } from "@/lib/content";

/**
 * A pattern is one of the incident `topics`, given a name and a one-line
 * definition. The definitions describe the failure class in general — they
 * make no claim about any single incident; those live in the posts.
 */
const COPY: Record<string, { name: string; blurb: string }> = {
  "software-bug": { name: "Latent bugs", blurb: "Code that was wrong all along, waiting for the input, load or date that finally exercised it." },
  security: { name: "Security failures", blurb: "Attackers got in, or a control everyone relied on turned out not to hold." },
  "cascading-failure": { name: "Cascading failures", blurb: "One component falls over, its load or errors move to the next, and the failure spreads faster than people can contain it." },
  automation: { name: "Automation gone wrong", blurb: "Tools built to remove human error did exactly what they were told, at machine speed and fleet scale." },
  auth: { name: "Auth and identity", blurb: "Logins, tokens, sessions and permissions — when they break, everything behind them breaks too, or opens up." },
  capacity: { name: "Capacity and overload", blurb: "Demand outgrew what a system could serve, or a limit nobody had hit before was finally reached." },
  "data-leak": { name: "Data leaks", blurb: "Private data reached people who should never have seen it." },
  "config-change": { name: "Bad config pushes", blurb: "No code changed. A setting, rule or flag did — and went everywhere at once." },
  networking: { name: "Networking", blurb: "Routes, links, load balancers and the plumbing every other system silently assumes will be there." },
  deploy: { name: "Bad deploys", blurb: "A release went out and took production down with it." },
  dependency: { name: "Hidden dependencies", blurb: "Something you didn't know you depended on failed, and took you with it." },
  "human-error": { name: "Operator actions", blurb: "A routine command, script or manual step did far more than the person running it expected — because nothing stopped it." },
  "supply-chain": { name: "Supply-chain attacks", blurb: "The code you trusted — a package, a build tool, a vendor — was the thing that got compromised." },
  bgp: { name: "BGP", blurb: "The internet's routing protocol believes what it's told. Sometimes it's told something wrong." },
  monitoring: { name: "Monitoring blind spots", blurb: "The failure was happening, but the dashboards, alerts or status page couldn't see it — or went down with it." },
  database: { name: "Databases", blurb: "Failovers, schema changes and query plans: where the state lives is where the hardest outages live." },
  backup: { name: "Backups and recovery", blurb: "Whether the last copy existed, was recent, and actually restored when it was needed." },
  dns: { name: "DNS", blurb: "When names stop resolving, every healthy service behind them is unreachable too." },
  rollback: { name: "Rollbacks", blurb: "The fix was to go back. Going back turned out to be slow, broken or impossible." },
  "power-cooling": { name: "Power and cooling", blurb: "Physical data-centre failures: lost power, failed generators, overheating halls." },
  certificate: { name: "Certificates and trust", blurb: "The chain of trust behind TLS and code signing: certificates that expired, were mis-issued, or were signed by the wrong hands." },
  cache: { name: "Caching", blurb: "Caches hide load until they empty, and serve the wrong thing when they're wrong." },
  storage: { name: "Storage", blurb: "Disks, volumes and object stores filling up, slowing down or disappearing." },
  replication: { name: "Replication", blurb: "Copies of data drifting apart, or being promoted at the wrong moment." },
  hardware: { name: "Hardware", blurb: "Physical faults — chips, disks, switches — that software assumed would never happen." },
  migration: { name: "Migrations", blurb: "Moving data or systems from old to new, with production running the whole time." },
  "time-handling": { name: "Time bugs", blurb: "Leap days, leap seconds, time zones and clocks: the dates nobody tested." },
  ddos: { name: "DDoS", blurb: "Traffic floods meant to knock a service offline — and the emergency defences that sometimes did damage of their own." },
  regex: { name: "Regex", blurb: "One regular expression, one pathological input, every CPU pinned." },
};

/**
 * How people phrase a search for this pattern, singular ("data leak" →
 * "data leak examples"). Falls back to the lower-cased pattern name.
 */
const TERM: Record<string, string> = {
  "software-bug": "software bug",
  security: "security incident",
  "cascading-failure": "cascading failure",
  automation: "automation failure",
  auth: "authentication outage",
  capacity: "capacity outage",
  "data-leak": "data leak",
  "config-change": "configuration change outage",
  networking: "network outage",
  deploy: "bad deployment",
  dependency: "dependency failure",
  "human-error": "human error outage",
  "supply-chain": "supply chain attack",
  bgp: "BGP outage",
  monitoring: "monitoring failure",
  database: "database outage",
  backup: "backup failure",
  dns: "DNS outage",
  rollback: "failed rollback",
  "power-cooling": "data center power outage",
  certificate: "certificate outage",
  cache: "cache failure",
  storage: "storage outage",
  replication: "replication failure",
  hardware: "hardware failure",
  migration: "failed migration",
  "time-handling": "time bug",
  ddos: "DDoS attack",
  regex: "regex outage",
};

export function patternTerm(slug: string): string {
  return TERM[slug] ?? patternName(slug).toLowerCase();
}

/**
 * Other names people search for a pattern by, from Search Console queries.
 * Used in the description only; the title keeps the one term.
 */
const ALSO: Record<string, string> = {
  "data-leak": "data leakage",
};

export const patternAlso = (slug: string): string | null => ALSO[slug] ?? null;

/** Broad buckets that tag a third of the archive each; listed after the specific patterns. */
const CATCH_ALL = new Set(["software-bug", "security"]);

export type Pattern = {
  slug: string;
  name: string;
  blurb: string;
  incidents: Incident[];
  companies: string[];
  firstYear: number;
  lastYear: number;
  /** Sum of durations where the source states one; `timed` says how many did. */
  totalMin: number;
  timed: number;
  /** The longest incident whose source states a duration. */
  longest: Incident | null;
  /** Other patterns that show up alongside this one, most frequent first. */
  related: Array<{ slug: string; name: string; count: number }>;
};

function titleCase(slug: string): string {
  return slug.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export function patternName(slug: string): string {
  return COPY[slug]?.name ?? titleCase(slug);
}

let cache: Pattern[] | null = null;

/** Every topic with at least one incident, biggest first. */
export function allPatterns(): Pattern[] {
  if (cache) return cache;
  const byTopic = new Map<string, Incident[]>();
  for (const i of allIncidents()) {
    for (const t of i.topics) {
      if (!byTopic.has(t)) byTopic.set(t, []);
      byTopic.get(t)!.push(i);
    }
  }

  cache = [...byTopic.entries()]
    .map(([slug, list]) => {
      const incidents = [...list].sort((a, b) => b.date.localeCompare(a.date));
      const years = incidents.map((i) => i.year);
      const timedList = incidents.filter((i) => (i.durationMin ?? 0) > 0);
      const co = new Map<string, number>();
      for (const i of incidents) for (const t of i.topics) if (t !== slug) co.set(t, (co.get(t) ?? 0) + 1);
      const companyCount = new Map<string, number>();
      for (const i of incidents) companyCount.set(i.company, (companyCount.get(i.company) ?? 0) + 1);

      return {
        slug,
        name: patternName(slug),
        blurb: COPY[slug]?.blurb ?? "",
        incidents,
        companies: [...companyCount.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c),
        firstYear: Math.min(...years),
        lastYear: Math.max(...years),
        totalMin: timedList.reduce((s, i) => s + (i.durationMin ?? 0), 0),
        timed: timedList.length,
        longest: [...timedList].sort((a, b) => (b.durationMin ?? 0) - (a.durationMin ?? 0))[0] ?? null,
        related: [...co.entries()]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([s, count]) => ({ slug: s, name: patternName(s), count })),
      };
    })
    .sort(
      (a, b) =>
        Number(CATCH_ALL.has(a.slug)) - Number(CATCH_ALL.has(b.slug)) ||
        b.incidents.length - a.incidents.length ||
        a.name.localeCompare(b.name),
    );
  return cache;
}

export const patternBySlug = (slug: string) => allPatterns().find((p) => p.slug === slug);
