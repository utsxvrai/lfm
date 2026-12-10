import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { allIncidents } from "@/lib/content";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

/** Same content root the sync script reads: the repo, one level above web/. */
const ROOT = resolve(process.env.CONTENT_DIR ?? join(process.cwd(), ".."));

/** Drop frontmatter and inline SVG diagrams; keep the markdown body. */
function body(raw: string, url: string): string {
  return raw
    .replace(/^---\n[\s\S]*?\n---\n/, "")
    .replace(/<figure[\s\S]*?<\/figure>|<svg[\s\S]*?<\/svg>/g, `(Diagram: see ${url})`)
    .trim();
}

/** llms-full.txt: every incident write-up as markdown, newest first. */
export function GET() {
  const incidents = [...allIncidents()].sort((a, b) => b.date.localeCompare(a.date));

  const parts = incidents.map((i) => {
    const url = `${SITE}/incidents/${i.slug}`;
    const raw = readFileSync(join(ROOT, "incidents", `${i.slug}.md`), "utf8");
    const meta = [
      `URL: ${url}`,
      `Company: ${i.company}`,
      `Date: ${i.date}`,
      `Kind: ${i.kind}`,
      i.durationMin ? `Duration (per source): ${i.durationMin} min` : null,
      i.impact ? `Impact: ${i.impact}` : null,
      i.rule ? `Lesson: ${i.rule}` : null,
      `Primary source: ${i.postmortem}`,
    ].filter(Boolean);
    return `${meta.join("\n")}\n\n${body(raw, url)}`;
  });

  const head = `# Learn From Mistakes: full text\n\n> ${incidents.length} production incidents, each rebuilt from its primary source. Index: ${SITE}/llms.txt\n`;
  return new Response(`${head}\n${parts.join("\n\n---\n\n")}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
