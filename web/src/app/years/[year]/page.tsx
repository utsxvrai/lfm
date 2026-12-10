import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allYears, yearData } from "@/lib/collections";
import { LessonList } from "@/components/LessonList";
import { OG_BASE, TWITTER_BASE, clip, withFeed } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { collectionLd, incidentLink } from "@/lib/ld";

type Props = { params: Promise<{ year: string }> };

export function generateStaticParams() {
  return allYears().map((y) => ({ year: String(y.year) }));
}

export const dynamicParams = false;

function summary(year: number) {
  const y = yearData(year);
  if (!y) return null;
  const companies = [...new Set(y.incidents.map((i) => i.company))];
  const outages = y.incidents.filter((i) => i.kind === "outage").length;
  const breaches = y.incidents.filter((i) => i.kind === "security-breach").length;
  return { ...y, companies, outages, breaches };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year } = await params;
  const s = summary(Number(year));
  if (!s) return {};
  const title = `Biggest tech outages and breaches of ${s.year}: ${s.incidents.length} postmortems explained`;
  const description = `${s.incidents.length} incidents from ${s.year} at ${s.companies.slice(0, 4).join(", ")} and more, each explained from the official postmortem with the lesson it teaches.`;
  return {
    title,
    description: clip(description),
    alternates: withFeed(`/years/${s.year}`),
    openGraph: { ...OG_BASE, title, description, url: `/years/${s.year}`, images: ["/opengraph-image"] },
    twitter: { ...TWITTER_BASE, title, description },
  };
}

export default async function YearPage({ params }: Props) {
  const { year } = await params;
  const s = summary(Number(year));
  if (!s) notFound();
  const years = allYears().map((y) => y.year);
  const idx = years.indexOf(s.year);
  const newer = years[idx - 1];
  const older = years[idx + 1];
  const ld = collectionLd({ name: `Tech outages and breaches of ${s.year}`, path: `/years/${s.year}`, crumbs: [{ name: "Years", path: "/years" }], items: s.incidents.map(incidentLink) });

  return (
    <div className="page-wide py-12 sm:py-14">
      <JsonLd data={ld} />
      <Link href="/years" className="text-[0.85rem] dimmer no-underline hover:underline">
        ← All years
      </Link>
      <header className="page-head mt-6">
        <p className="eyebrow">Year</p>
        <h1>The biggest outages and breaches of {s.year}</h1>
        <p className="page-lede">
          {s.incidents.length} incidents at {s.companies.length} {s.companies.length === 1 ? "company" : "companies"}, each
          rebuilt from the official postmortem or report: what engineers believed, what actually happened, and the lesson.
        </p>
      </header>

      <div className="stat-row mt-8">
        <div>
          <b className="tnum">{s.incidents.length}</b>
          <span>incidents</span>
        </div>
        <div>
          <b className="tnum">{s.outages}</b>
          <span>outages</span>
        </div>
        <div>
          <b className="tnum">{s.breaches}</b>
          <span>breaches</span>
        </div>
      </div>

      <section className="mt-12" aria-labelledby="list-title">
        <h2 id="list-title" className="section-title">
          Every {s.year} incident, and what it teaches
        </h2>
        <LessonList incidents={s.incidents} nav="year-list" />
      </section>

      <nav className="pager mt-12" aria-label="Other years">
        {older ? (
          <Link href={`/years/${older}`} className="no-underline">
            <span className="dir">← Earlier</span>
            <span className="font-semibold">{older}</span>
          </Link>
        ) : (
          <span />
        )}
        {newer && (
          <Link href={`/years/${newer}`} className="no-underline text-right">
            <span className="dir">Later →</span>
            <span className="font-semibold">{newer}</span>
          </Link>
        )}
      </nav>
    </div>
  );
}
