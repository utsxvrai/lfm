import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allCompanies, companyBySlug } from "@/lib/companies";
import { formatTimeLost } from "@/lib/content";
import { prettyDate } from "@/components/ArchiveRow";
import { Avatar } from "@/components/Avatar";
import { OG_BASE, TWITTER_BASE, clip, withFeed } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { collectionLd, incidentLink } from "@/lib/ld";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return allCompanies().map((c) => ({ slug: c.slug }));
}

export const dynamicParams = false;

const noun = (n: number) => (n === 1 ? "incident" : "incidents");

/** "2026-08-17" -> "Aug 2026". */
const monthYear = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = companyBySlug(slug);
  if (!c) return {};
  const n = c.incidents.length;
  const span = c.firstYear === c.lastYear ? String(c.firstYear) : `${c.firstYear}–${c.lastYear}`;
  // "<Company> outage history" is how people search after an outage; naming the
  // newest incident makes the snippet specific instead of a template.
  const title = `${c.name} outage history: ${n} postmortem${n === 1 ? "" : "s"} explained (${span})`;
  const latest = c.incidents[0];
  const description = `Every ${c.name} outage and incident from ${span}, rebuilt from the official postmortem. Latest, ${monthYear(latest.date)}: ${latest.title}`;
  return {
    title,
    description: clip(description),
    alternates: withFeed(`/companies/${c.slug}`),
    openGraph: { ...OG_BASE, title, description, url: `/companies/${c.slug}`, },
    twitter: { ...TWITTER_BASE, title, description },
  };
}

export default async function CompanyPage({ params }: Props) {
  const { slug } = await params;
  const c = companyBySlug(slug);
  if (!c) notFound();

  const span = c.firstYear === c.lastYear ? String(c.firstYear) : `${c.firstYear}–${c.lastYear}`;
  const patterns = c.patterns.slice(0, 8);
  const ld = collectionLd({ name: `${c.name} outages and incidents`, path: `/companies/${c.slug}`, crumbs: [{ name: "Companies", path: "/companies" }], items: c.incidents.map(incidentLink) });

  return (
    <div className="page-wide py-12 sm:py-14">
      <JsonLd data={ld} />
      <Link href="/companies" className="text-[0.85rem] dimmer no-underline hover:underline">
        ← All companies
      </Link>

      <div className="pattern-layout mt-6">
        <div className="min-w-0">
          <header className="page-head">
            <p className="eyebrow">Company</p>
            <h1 className="flex items-center gap-3">
              <Avatar name={c.name} size={40} />
              {c.name} outage history
            </h1>
            <p className="page-lede">
              Every {c.name} incident in the archive, rebuilt from the official postmortem or report.
            </p>
          </header>

          <div className="stat-row mt-8">
            <div>
              <b className="tnum">{c.incidents.length}</b>
              <span>{noun(c.incidents.length)}</span>
            </div>
            <div>
              <b className="tnum">{span}</b>
              <span>first to latest</span>
            </div>
            {c.longest && (
              <div>
                <b className="tnum">{formatTimeLost(c.longest.durationMin)}</b>
                <span>longest · {c.longest.year}</span>
              </div>
            )}
          </div>

          <section className="mt-12" aria-labelledby="list-title">
            <h2 id="list-title" className="section-title">
              What went wrong, and what it teaches
            </h2>
            <ol className="lesson-list mt-4">
              {c.incidents.map((i) => (
                <li key={i.slug}>
                  <Link
                    href={`/incidents/${i.slug}`}
                    className="lesson no-underline"
                    data-lfm-nav="company-list"
                  >
                    <span className="lesson-meta">
                      <span className="tnum">{prettyDate(i.date)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{i.kind.replace(/-/g, " ")}</span>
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
          {patterns.length > 0 && (
            <section aria-labelledby="pat-title">
              <p id="pat-title" className="side-title">
                Patterns {c.name} ran into
              </p>
              <div className="flex flex-wrap gap-1.5">
                {patterns.map((p) => (
                  <Link key={p.slug} href={`/patterns/${p.slug}`} className="tag no-underline">
                    {p.name}
                    <span className="n">{p.count}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
          <Link href="/companies" className="side-more" data-lfm-nav="company-all">
            Every company in the archive →
          </Link>
        </aside>
      </div>
    </div>
  );
}
