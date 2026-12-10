import type { Metadata } from "next";
import Link from "next/link";
import { allIncidents } from "@/lib/content";
import { allPatterns } from "@/lib/patterns";
import { OG_BASE, TWITTER_BASE, withFeed } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { collectionLd, incidentLink } from "@/lib/ld";

const count = allIncidents().filter((i) => i.rule).length;

export const metadata: Metadata = {
  title: `${count} lessons from real production outages`,
  description: `One rule from each of ${count} public postmortems (AWS, Google, Cloudflare, Microsoft, GitHub and more), grouped by failure pattern. Each links to the full story and its source.`,
  alternates: withFeed("/lessons"),
  openGraph: { ...OG_BASE, url: "/lessons", title: `${count} lessons from real production outages`, images: ["/opengraph-image"] },
  twitter: TWITTER_BASE,
};

/**
 * Every incident's one-line rule, filed once, under the first of its patterns
 * in pattern order (specific patterns before the broad "Latent bugs" and
 * "Security failures" buckets).
 */
export default function LessonsPage() {
  const patterns = allPatterns();
  const rank = new Map(patterns.map((p, n) => [p.slug, n]));
  const home = (topics: string[]) =>
    [...topics].sort((a, b) => (rank.get(a) ?? 1e9) - (rank.get(b) ?? 1e9))[0];
  const groups = patterns
    .map((p) => ({ p, items: p.incidents.filter((i) => i.rule && home(i.topics) === p.slug) }))
    .filter((g) => g.items.length > 0);
  const ld = collectionLd({ name: "Lessons from production outages", path: "/lessons", items: groups.flatMap((g) => g.items).map(incidentLink) });

  return (
    <div className="wrap py-12 sm:py-16">
      <JsonLd data={ld} />
      <header className="page-head">
        <p className="eyebrow">Lessons</p>
        <h1>{count} lessons from real production outages</h1>
        <p className="page-lede">
          One rule from each postmortem in the archive, grouped by what went wrong. Every line links to the full story and
          the company&apos;s own write-up.
        </p>
      </header>

      <nav className="mt-8 flex flex-wrap gap-1.5" aria-label="Jump to a pattern">
        {groups.map(({ p, items }) => (
          <a key={p.slug} href={`#${p.slug}`} className="tag no-underline">
            {p.name}
            <span className="n">{items.length}</span>
          </a>
        ))}
      </nav>

      {groups.map(({ p, items }) => (
        <section key={p.slug} id={p.slug} className="mt-14 scroll-mt-20" aria-labelledby={`h-${p.slug}`}>
          <h2 id={`h-${p.slug}`} className="section-title">
            <Link href={`/patterns/${p.slug}`} className="no-underline hover:underline">
              {p.name}
            </Link>
          </h2>
          <ol className="rules-list mt-4">
            {items.map((i) => (
              <li key={i.slug}>
                <p className="rule-text">{i.rule}</p>
                <Link href={`/incidents/${i.slug}`} className="rule-src no-underline hover:underline" data-lfm-nav="lessons-src">
                  {i.company}, {i.year} →
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
