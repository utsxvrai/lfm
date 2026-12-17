import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allPatterns, patternAlso, patternBySlug, patternTerm } from "@/lib/patterns";
import { formatTimeLost } from "@/lib/content";
import { prettyDate } from "@/components/ArchiveRow";
import { Avatar } from "@/components/Avatar";
import { OG_BASE, SITE, TWITTER_BASE, clip, withFeed } from "@/lib/site";
import { companyHref } from "@/lib/companies";

type Props = { params: Promise<{ topic: string }> };

export function generateStaticParams() {
  return allPatterns().map((p) => ({ topic: p.slug }));
}

export const dynamicParams = false;

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic } = await params;
  const p = patternBySlug(topic);
  if (!p) return {};
  const term = patternTerm(p.slug);
  const title = `${cap(term)} examples: ${p.incidents.length} real incidents, explained`;
  const also = patternAlso(p.slug);
  const at = p.companies.length > 4 ? `${p.companies.slice(0, 4).join(", ")} and more` : p.companies.join(", ");
  const description = `${p.incidents.length} real ${term}${also ? ` (${also})` : ""} examples at ${at}, each rebuilt from the company's own postmortem with the lesson it teaches. ${p.blurb}`;
  return {
    title,
    description: clip(description),
    alternates: withFeed(`/patterns/${p.slug}`),
    openGraph: { ...OG_BASE, title, description, url: `/patterns/${p.slug}`, },
    twitter: { ...TWITTER_BASE, title, description },
  };
}

export default async function PatternPage({ params }: Props) {
  const { topic } = await params;
  const p = patternBySlug(topic);
  if (!p) notFound();

  const span = p.firstYear === p.lastYear ? String(p.firstYear) : `${p.firstYear}–${p.lastYear}`;
  // A list of 1s says nothing; only show the company breakdown when someone repeats.
  const repeats = p.companies.length < p.incidents.length;
  const term = patternTerm(p.slug);
  const listLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${cap(term)} examples`,
    numberOfItems: p.incidents.length,
    itemListElement: p.incidents.map((i, n) => ({
      "@type": "ListItem",
      position: n + 1,
      url: `${SITE}/incidents/${i.slug}`,
      name: i.title,
    })),
  };

  return (
    <div className="page-wide py-12 sm:py-14">
      <script
        type="application/ld+json"
        // Static, build-time data from our own frontmatter; `<` is escaped so it can't close the tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(listLd).replace(/</g, "\\u003c") }}
      />
      <Link href="/patterns" className="text-[0.85rem] dimmer no-underline hover:underline">
        ← All patterns
      </Link>

      <div className={`pattern-layout mt-6${repeats ? "" : " single"}`}>
        <div className="min-w-0">
          <header className="page-head">
            <p className="eyebrow">Pattern</p>
            <h1>{p.name}</h1>
            {p.blurb && <p className="page-lede">{p.blurb}</p>}
          </header>

          <div className="stat-row mt-8">
            <div>
              <b className="tnum">{p.incidents.length}</b>
              <span>incidents</span>
            </div>
            <div>
              <b className="tnum">{p.companies.length}</b>
              <span>companies</span>
            </div>
            <div>
              <b className="tnum">{span}</b>
              <span>first to latest</span>
            </div>
            {p.longest && (
              <div>
                <b className="tnum">{formatTimeLost(p.longest.durationMin)}</b>
                <span>
                  longest · {p.longest.company} {p.longest.year}
                </span>
              </div>
            )}
          </div>

          <section className="mt-12" aria-labelledby="list-title">
            <h2 id="list-title" className="section-title">
              {p.incidents.length} real {term} examples, and what each one teaches
            </h2>
            <ol className="lesson-list mt-4">
              {p.incidents.map((i) => (
                <li key={i.slug}>
                  <Link
                    href={`/incidents/${i.slug}`}
                    className="lesson no-underline"
                    data-lfm-nav="pattern-list"
                  >
                    <span className="lesson-meta">
                      <Avatar name={i.company} size={20} />
                      <span className="co">{i.company}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tnum">{prettyDate(i.date)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{i.readingTime} min read</span>
                    </span>
                    <span className="lesson-title">{i.belief ?? i.title}</span>
                    {i.rule && (
                      <span className="lesson-rule">
                        <span className="lesson-k">Lesson</span>
                        {i.rule}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="sidebar pattern-side">
          {repeats && (
            <section aria-labelledby="who-title">
              <p id="who-title" className="side-title">
                Who it happened to
              </p>
              <ul className="co-list">
                {p.companies.map((c) => (
                  <li key={c}>
                    <Link href={companyHref(c)} className="co-item no-underline">
                      <Avatar name={c} size={20} />
                      <span>{c}</span>
                      <span className="n tnum">{p.incidents.filter((i) => i.company === c).length}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {p.related.length > 0 && (
            <section aria-labelledby="related-title">
              <p id="related-title" className="side-title">
                Often shows up with
              </p>
              <div className="flex flex-wrap gap-1.5">
                {p.related.map((r) => (
                  <Link key={r.slug} href={`/patterns/${r.slug}`} className="tag no-underline">
                    {r.name}
                    <span className="n">{r.count}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
