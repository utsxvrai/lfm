import type { Metadata } from "next";
import Link from "next/link";
import { allYears } from "@/lib/collections";
import { OG_BASE, TWITTER_BASE, withFeed } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { collectionLd, incidentLink } from "@/lib/ld";

export const metadata: Metadata = {
  title: "Tech outages by year",
  description: "Famous production outages and security breaches, year by year from 2005, each explained from its postmortem.",
  alternates: withFeed("/years"),
  openGraph: { ...OG_BASE, url: "/years", title: "Tech outages by year — Learn From Mistakes", images: ["/opengraph-image"] },
  twitter: TWITTER_BASE,
};

export default function YearsPage() {
  const years = allYears();
  const ld = collectionLd({ name: "Tech outages by year", path: "/years", items: years.map((y) => ({ name: `Outages of ${y.year}`, path: `/years/${y.year}` })) });
  return (
    <div className="page-wide py-12 sm:py-14">
      <JsonLd data={ld} />
      <header className="page-head">
        <p className="eyebrow">Years</p>
        <h1>Outages and breaches, year by year</h1>
        <p className="page-lede">
          Pick a year for every incident in it and the lesson each one teaches. For all of them on one chart, see the{" "}
          <Link href="/timeline">timeline</Link>.
        </p>
      </header>
      <ul className="company-grid mt-10">
        {years.map((y) => (
          <li key={y.year}>
            <Link href={`/years/${y.year}`} className="company-card no-underline" data-lfm-nav="year-card">
              <span className="company-n tnum">{y.year}</span>
              <span className="min-w-0">
                <span className="company-sub">{[...new Set(y.incidents.map((i) => i.company))].slice(0, 3).join(", ")}</span>
              </span>
              <span className="company-sub tnum">{y.incidents.length}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
