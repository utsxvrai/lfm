import { allIncidents } from "@/lib/content";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

/** Full posts are ~25KB each; readers only need the latest few. */
const LIMIT = 30;

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Incident dates may be "YYYY-MM"; RSS wants a full RFC 822 date. */
function rfc822(date: string): string {
  const [y, m = 1, d = 1] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toUTCString();
}

/**
 * RSS 2.0 of the latest write-ups. Ordered by `published` (when the post went
 * live) so an old incident written up today still reaches subscribers as new;
 * posts without it fall back to the incident date.
 */
export function GET(): Response {
  const when = (i: { published: string | null; date: string }) => i.published ?? i.date;
  const items = [...allIncidents()]
    .sort((a, b) => when(b).localeCompare(when(a)))
    .slice(0, LIMIT)
    .map((i) => {
      const url = `${SITE}/incidents/${i.slug}`;
      return `    <item>
      <title>${esc(i.belief ?? i.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <pubDate>${rfc822(when(i))}</pubDate>
      <description>${esc(i.dek)}</description>
      ${i.topics.map((t) => `<category>${esc(t)}</category>`).join("")}
      <content:encoded><![CDATA[<h1>${esc(i.title)}</h1>${i.html.replace(/]]>/g, "]]]]><![CDATA[>")}<p><a href="${esc(i.postmortem)}">Primary source</a></p>]]></content:encoded>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Learn From Mistakes</title>
    <link>${SITE}</link>
    <description>The biggest production failures, explained from their postmortems.</description>
    <language>en</language>
    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
