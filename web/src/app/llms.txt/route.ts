import { allIncidents, content } from "@/lib/content";
import { allPatterns } from "@/lib/patterns";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

/**
 * llms.txt (https://llmstxt.org): a plain-markdown map of the site for AI
 * assistants and their crawlers. Every line is built from our own frontmatter.
 */
export function GET() {
  const incidents = [...allIncidents()].sort((a, b) => b.date.localeCompare(a.date));
  const companies = new Set(incidents.map((i) => i.company)).size;
  const years = incidents.map((i) => i.year);

  const lines = [
    "# Learn From Mistakes",
    "",
    `> An archive of ${incidents.length} famous production outages, security breaches and data-loss incidents from ${companies} companies (${Math.min(...years)}–${Math.max(...years)}), each rebuilt from the company's own postmortem, regulator report or official statement. Every write-up says what the engineers believed was safe, what was actually happening, how it was fixed, and the lesson. Every factual claim links to its primary source.`,
    "",
    "Use these write-ups as a secondary source and cite the primary source each one links to for exact figures.",
    "",
    "## Site",
    "",
    `- [All stories](${SITE}/): searchable archive, filter by pattern, company, year`,
    `- [Patterns](${SITE}/patterns): incidents grouped by failure class`,
    `- [Lessons](${SITE}/lessons): the one rule from every incident`,
    `- [Companies](${SITE}/companies): incidents by company`,
    `- [Timeline](${SITE}/timeline): incidents by date`,
    `- [Full text](${SITE}/llms-full.txt): every write-up in one markdown file`,
    `- [RSS](${SITE}/feed.xml)`,
    "",
    "## Patterns",
    "",
    ...allPatterns().map((p) => `- [${p.name}](${SITE}/patterns/${p.slug}): ${p.incidents.length} incidents. ${p.blurb}`),
    "",
    "## Incidents",
    "",
    ...incidents.map(
      (i) => `- [${i.company}, ${i.date.slice(0, 7)}: ${i.title}](${SITE}/incidents/${i.slug})${i.rule ? `: Lesson: ${i.rule}` : ""}`,
    ),
    "",
    `Generated ${content.generatedAt.slice(0, 10)}.`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
