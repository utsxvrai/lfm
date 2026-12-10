import type { Metadata } from "next";
import Link from "next/link";
import { allIncidents, formatTimeLost, type Incident } from "@/lib/content";
import { prettyDate } from "@/components/ArchiveRow";
import { Avatar } from "@/components/Avatar";
import { OG_BASE, TWITTER_BASE, withFeed } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { collectionLd, incidentLink } from "@/lib/ld";

export const metadata: Metadata = {
  title: "Timeline of outages and breaches",
  description:
    "Every incident in the archive on one timeline, year by year — and the longest outages side by side, from durations each company stated itself.",
  alternates: withFeed("/timeline"),
  openGraph: { ...OG_BASE, url: "/timeline", title: "Timeline of outages and breaches — Learn From Mistakes" },
  twitter: TWITTER_BASE,
};

const KINDS: Array<{ key: string; label: string }> = [
  { key: "outage", label: "Outage" },
  { key: "security-breach", label: "Security breach" },
  { key: "bug", label: "Bug" },
  { key: "data-loss", label: "Data loss" },
  { key: "financial-loss", label: "Financial loss" },
];

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

/** 0..1 position within the year. Month-only dates sit mid-month. */
function yearFraction(date: string): number {
  const [, m, d] = date.split("-").map(Number);
  const day = d ? d - 1 : 14;
  return Math.min(0.995, ((m - 1) + day / 30.5) / 12);
}

type Placed = { i: Incident; x: number; lane: number };

/** Stack markers that would overlap into lanes so every one stays clickable. */
function place(list: Incident[]): { placed: Placed[]; lanes: number } {
  const lastX: number[] = [];
  const placed = [...list]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((i) => {
      const x = yearFraction(i.date);
      let lane = lastX.findIndex((lx) => x - lx >= 0.045);
      if (lane === -1) lane = lastX.length;
      lastX[lane] = x;
      return { i, x, lane };
    });
  return { placed, lanes: Math.max(1, lastX.length) };
}

export default function TimelinePage() {
  const incidents = allIncidents();
  const years = [...new Set(incidents.map((i) => i.year))].sort((a, b) => b - a);
  const timed = incidents
    .filter((i) => (i.durationMin ?? 0) > 0)
    .sort((a, b) => (b.durationMin ?? 0) - (a.durationMin ?? 0));
  const maxMin = timed[0]?.durationMin ?? 1;
  const ld = collectionLd({ name: "Timeline of outages and breaches", path: "/timeline", items: [...incidents].sort((a, b) => b.date.localeCompare(a.date)).map(incidentLink) });

  return (
    <div className="page-wide py-12 sm:py-14">
      <JsonLd data={ld} />
      <header className="page-head">
        <p className="eyebrow">Timeline</p>
        <h1>{incidents.length} incidents, year by year</h1>
        <p className="page-lede">
          Each dot is one incident, placed on the day it happened. Hover a dot for the story; click or tap to read it.
        </p>
        <ul className="tl-legend mt-5" aria-label="Legend">
          {KINDS.map((k) => (
            <li key={k.key}>
              <span className={`tl-swatch k-${k.key}`} aria-hidden="true" />
              {k.label}
            </li>
          ))}
        </ul>
      </header>

      <section className="tl mt-10" aria-label="Incidents by year">
        <div className="tl-row tl-axis" aria-hidden="true">
          <span />
          <div className="tl-months">
            {MONTHS.map((m, n) => (
              <span key={n}>{m}</span>
            ))}
          </div>
          <span />
        </div>
        {years.map((y) => {
          const list = incidents.filter((i) => i.year === y);
          const { placed, lanes } = place(list);
          return (
            <div key={y} className="tl-row">
              <span className="tl-year tnum">{y}</span>
              <div className="tl-track" style={{ height: `${lanes * 18 + 10}px` }}>
                {placed.map(({ i, x, lane }) => (
                  <Link
                    key={i.slug}
                    href={`/incidents/${i.slug}`}
                    className={`tl-dot k-${i.kind}${x < 0.3 ? " tip-l" : x > 0.7 ? " tip-r" : ""}`}
                    style={{ left: `${x * 100}%`, top: `${lane * 18 + 5}px` }}
                    aria-label={`${i.company}, ${prettyDate(i.date)}: ${i.belief ?? i.title}`}
                    data-lfm-nav="timeline-dot"
                  >
                    <span className="tl-tip" aria-hidden="true">
                      <span className="tl-tip-meta">
                        {i.company} · {prettyDate(i.date)}
                      </span>
                      <span className="tl-tip-title">{i.belief ?? i.title}</span>
                    </span>
                  </Link>
                ))}
              </div>
              <span className="tl-n tnum">{list.length}</span>
            </div>
          );
        })}
      </section>

      {timed.length > 0 && (
        <section className="mt-16" aria-labelledby="dur-title">
          <h2 id="dur-title" className="section-title">
            How long they lasted
          </h2>
          <p className="dimmer text-[0.9rem] mt-1">
            Only the {timed.length} incidents whose own source states a duration, to scale.
          </p>
          <ol className="dur-list mt-6">
            {timed.map((i) => (
              <li key={i.slug}>
                <Link href={`/incidents/${i.slug}`} className="dur-item no-underline" data-lfm-nav="timeline-duration">
                  <span className="dur-label">
                    <Avatar name={i.company} size={18} />
                    <span className="truncate">
                      {i.company} <span className="dimmer">· {i.year}</span>
                    </span>
                  </span>
                  <span className="dur-bar-wrap">
                    <span
                      className={`dur-bar k-${i.kind}`}
                      style={{ width: `${Math.max(0.6, ((i.durationMin ?? 0) / maxMin) * 100)}%` }}
                    />
                    <span className="dur-val tnum">{formatTimeLost(i.durationMin)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
