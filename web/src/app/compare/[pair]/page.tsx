import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { COMPARISONS, comparisonBySlug, comparisonCompanies } from "@/lib/compare";
import { formatTimeLost } from "@/lib/content";
import { Avatar } from "@/components/Avatar";
import { JsonLd } from "@/components/JsonLd";
import { collectionLd, incidentLink } from "@/lib/ld";
import { OG_BASE, TWITTER_BASE, clip, withFeed } from "@/lib/site";

type Props = { params: Promise<{ pair: string }> };

export function generateStaticParams() {
  return COMPARISONS.map((c) => ({ pair: c.slug }));
}

export const dynamicParams = false;

const KIND_LABEL: Record<string, string> = {
  outage: "Outages",
  "security-breach": "Security breaches",
  "data-loss": "Data loss",
  "financial-loss": "Financial loss",
  bug: "Bugs",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { pair } = await params;
  const cmp = comparisonBySlug(pair);
  if (!cmp) return {};
  const cos = comparisonCompanies(cmp.companies);
  const title = `${cmp.title}: ${cos.map((c) => `${c.incidents.length} ${c.name}`).join(" vs ")} incidents compared`;
  const description = `${cos.map((c) => c.name).join(", ")} side by side: incidents in the archive, what kind they were, the failure patterns behind them and the longest stated outages, each from the official postmortem.`;
  return {
    title,
    description: clip(description),
    alternates: withFeed(`/compare/${cmp.slug}`),
    openGraph: { ...OG_BASE, title, description, url: `/compare/${cmp.slug}`, images: ["/opengraph-image"] },
    twitter: { ...TWITTER_BASE, title, description },
  };
}

export default async function ComparePage({ params }: Props) {
  const { pair } = await params;
  const cmp = comparisonBySlug(pair);
  if (!cmp) notFound();
  const cos = comparisonCompanies(cmp.companies);
  const kinds = [...new Set(cos.flatMap((c) => c.incidents.map((i) => i.kind)))];
  const longest = (c: (typeof cos)[number]) =>
    [...c.incidents].filter((i) => (i.durationMin ?? 0) > 0).sort((a, b) => (b.durationMin ?? 0) - (a.durationMin ?? 0))[0];
  const span = (c: (typeof cos)[number]) => (c.firstYear === c.lastYear ? String(c.firstYear) : `${c.firstYear}–${c.lastYear}`);
  const ld = collectionLd({
    name: cmp.title,
    path: `/compare/${cmp.slug}`,
    crumbs: [{ name: "Companies", path: "/companies" }],
    items: cos.flatMap((c) => c.incidents.map(incidentLink)),
  });

  return (
    <div className="page-wide py-12 sm:py-14">
      <JsonLd data={ld} />
      <header className="page-head">
        <p className="eyebrow">Compare</p>
        <h1>{cmp.title}</h1>
        <p className="page-lede">
          Every {cos.map((c) => c.name).join(", ")} incident in the archive, side by side. These are counts of public
          postmortems we have written up, not a reliability ranking: companies that publish more detailed postmortems
          show up more.
        </p>
      </header>

      <div className="cmp-scroll mt-10">
        <table className="cmp-table">
          <thead>
            <tr>
              <th scope="col" />
              {cos.map((c) => (
                <th key={c.slug} scope="col">
                  <Link href={`/companies/${c.slug}`} className="cmp-co no-underline">
                    <Avatar name={c.name} size={24} />
                    {c.name}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Incidents in the archive</th>
              {cos.map((c) => (
                <td key={c.slug} className="tnum cmp-big">
                  {c.incidents.length}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Years covered</th>
              {cos.map((c) => (
                <td key={c.slug} className="tnum">
                  {span(c)}
                </td>
              ))}
            </tr>
            {kinds.map((k) => (
              <tr key={k}>
                <th scope="row">{KIND_LABEL[k] ?? k}</th>
                {cos.map((c) => (
                  <td key={c.slug} className="tnum">
                    {c.incidents.filter((i) => i.kind === k).length}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">Top failure patterns</th>
              {cos.map((c) => (
                <td key={c.slug}>
                  <ul className="cmp-list">
                    {c.patterns.slice(0, 4).map((p) => (
                      <li key={p.slug}>
                        <Link href={`/patterns/${p.slug}`}>{p.name}</Link> <span className="dimmer tnum">{p.count}</span>
                      </li>
                    ))}
                  </ul>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Longest stated outage</th>
              {cos.map((c) => {
                const l = longest(c);
                return (
                  <td key={c.slug}>
                    {l ? (
                      <Link href={`/incidents/${l.slug}`}>
                        <b className="tnum">{formatTimeLost(l.durationMin)}</b> · {l.year}
                      </Link>
                    ) : (
                      <span className="dimmer">No source states one</span>
                    )}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      <div className="cmp-cols mt-12">
        {cos.map((c) => (
          <section key={c.slug} aria-labelledby={`cmp-${c.slug}`}>
            <h2 id={`cmp-${c.slug}`} className="section-title">
              Latest {c.name} incidents
            </h2>
            <ol className="cmp-latest">
              {c.incidents.slice(0, 5).map((i) => (
                <li key={i.slug}>
                  <Link href={`/incidents/${i.slug}`} className="no-underline" data-lfm-nav="compare-latest">
                    <span className="dimmer tnum">{i.year}</span>
                    <span className="cmp-t">{i.belief ?? i.title}</span>
                  </Link>
                </li>
              ))}
            </ol>
            <Link href={`/companies/${c.slug}`} className="side-more">
              All {c.incidents.length} {c.name} incidents →
            </Link>
          </section>
        ))}
      </div>

      <p className="mt-12 text-[0.9rem] dimmer">
        Other comparisons:{" "}
        {COMPARISONS.filter((x) => x.slug !== cmp.slug).map((x, n) => (
          <span key={x.slug}>
            {n > 0 && " · "}
            <Link href={`/compare/${x.slug}`}>{x.title}</Link>
          </span>
        ))}
      </p>
    </div>
  );
}
