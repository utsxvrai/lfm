import type { Metadata } from "next";
import Link from "next/link";
import { allPatterns } from "@/lib/patterns";
import { Avatar } from "@/components/Avatar";
import { OG_BASE, TWITTER_BASE, withFeed } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { collectionLd, incidentLink } from "@/lib/ld";

export const metadata: Metadata = {
  title: "Common causes of production outages: every failure pattern, with real examples",
  description:
    "The same mistakes keep happening at different companies. Every incident in the archive, grouped by the pattern behind it — bad config pushes, cascading failures, BGP leaks, certificate failures and more.",
  alternates: withFeed("/patterns"),
  openGraph: { ...OG_BASE, url: "/patterns", title: "Common causes of production outages — Learn From Mistakes" },
  twitter: TWITTER_BASE,
};

export default function PatternsPage() {
  const patterns = allPatterns();
  const ld = collectionLd({ name: "Common causes of production outages", path: "/patterns", items: patterns.map((p) => ({ name: p.name, path: `/patterns/${p.slug}` })) });

  return (
    <div className="page-wide py-12 sm:py-14">
      <JsonLd data={ld} />
      <header className="page-head">
        <p className="eyebrow">Patterns</p>
        <h1>Different companies, same mistakes</h1>
        <p className="page-lede">
          Every incident in the archive, grouped by the failure pattern behind it. Pick one and read how it played out
          at each company. The details change; the shape doesn&apos;t.
        </p>
      </header>

      <ul className="pattern-grid mt-10">
        {patterns.map((p) => (
          <li key={p.slug}>
            <Link href={`/patterns/${p.slug}`} className="pattern-card no-underline" data-lfm-nav="pattern-card">
              <div className="pattern-card-top">
                <span>
                  <span className="pattern-count tnum">{p.incidents.length}</span>
                  <span className="pattern-unit">incidents</span>
                </span>
                <span className="pattern-span tnum">
                  {p.firstYear === p.lastYear ? p.firstYear : `${p.firstYear}–${p.lastYear}`}
                </span>
              </div>
              <h2 className="pattern-name">{p.name}</h2>
              <p className="pattern-blurb">{p.blurb}</p>
              <div className="pattern-cos" aria-label={`Companies: ${p.companies.slice(0, 5).join(", ")}`}>
                {p.companies.slice(0, 5).map((c) => (
                  <Avatar key={c} name={c} size={22} />
                ))}
                {p.companies.length > 5 && <span className="pattern-more">+{p.companies.length - 5}</span>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
