import type { Metadata } from "next";
import Link from "next/link";
import { archive, content, formatTimeLost, incidentBySlug } from "@/lib/content";
import { allPatterns, patternName } from "@/lib/patterns";
import { ArchiveFilter } from "@/components/ArchiveFilter";
import { Avatar } from "@/components/Avatar";
import { prettyDate } from "@/components/ArchiveRow";
import { withFeed } from "@/lib/site";

export const metadata: Metadata = { alternates: withFeed("/") };

/** The story the hero leads with: the one most readers already half-know. */
const FEATURED = "2017-02-amazon-s3-us-east-1";

/** Broad buckets that would crowd out the interesting patterns in the strip. */
const STRIP_SKIP = new Set(["software-bug", "security"]);

export default function Home() {
  const entries = archive();
  const companies = new Set(content.incidents.map((i) => i.company)).size;
  const years = entries.map((e) => e.year).filter(Boolean);
  const timed = content.incidents.filter((i) => (i.durationMin ?? 0) > 0);
  const longest = [...timed].sort((a, b) => (b.durationMin ?? 0) - (a.durationMin ?? 0)).slice(0, 6);
  const span = years.length ? Math.max(...years) - Math.min(...years) + 1 : 0;
  const featured = incidentBySlug(FEATURED) ?? content.incidents[0];
  const strip = allPatterns()
    .filter((p) => !STRIP_SKIP.has(p.slug))
    .slice(0, 8);

  const topicNames = Object.fromEntries(content.vocab.topics.map((t) => [t, patternName(t)]));
  // Newest write-ups first (by when they went live), then newest incident.
  const latest = [...content.incidents]
    .sort((a, b) => (b.published ?? "").localeCompare(a.published ?? "") || b.date.localeCompare(a.date))
    .slice(0, 5);
  const newestDay = latest[0]?.published ?? null;

  const stats = [
    { n: entries.length, label: "stories" },
    { n: companies, label: "companies" },
    ...(span > 0 ? [{ n: span, label: "years" }] : []),
    { n: timed.length, label: "with known duration" },
  ];

  return (
    <>
      <section className="home-hero">
        <div className="hero-main">
          <p className="eyebrow">Postmortems, retold</p>
          <h1 className="hero-title">
            The biggest things that ever broke in production, explained from their postmortems.
          </h1>
          <p className="hero-lede">
            Each one rebuilt from the company&apos;s own write-up: what engineers believed, what was actually
            happening, and the lesson. Every claim links to its source.
          </p>
          <dl className="hero-stats">
            {stats.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd className="tnum">{s.n}</dd>
              </div>
            ))}
          </dl>
        </div>

        {featured && (
          <Link
            href={`/incidents/${featured.slug}`}
            className={`featured k-${featured.kind} no-underline`}
            data-lfm-nav="hero-featured"
          >
            <span className="featured-top">
              <span className="featured-badge">
                <span className="dot" aria-hidden="true" />
                Featured · {featured.kind.replace(/-/g, " ")}
              </span>
              <span className="tnum">{featured.readingTime} min read</span>
            </span>
            <span className="featured-co">
              <Avatar name={featured.company} size={36} />
              <span>
                <b>{featured.company}</b>
                <span className="tnum">{prettyDate(featured.date)}</span>
              </span>
            </span>
            <span className="featured-title">{featured.belief ?? featured.title}</span>
            <span className="featured-dek">{featured.dek}</span>
            <span className="featured-cta">Read the story →</span>
          </Link>
        )}
      </section>

      <nav className="pattern-strip" aria-label="Patterns">
        <span className="strip-label">Patterns</span>
        <div className="strip-scroll">
          {strip.map((p) => (
            <Link key={p.slug} href={`/patterns/${p.slug}`} className="strip-pill no-underline" data-lfm-nav="home-strip">
              {p.name}
              <span className="n tnum">{p.incidents.length}</span>
            </Link>
          ))}
        </div>
        <Link href="/patterns" className="strip-all" data-lfm-nav="home-strip-all">
          All patterns →
        </Link>
      </nav>

      <ArchiveFilter entries={entries} topicNames={topicNames} header={null}>
        <aside className="sidebar">
          {newestDay && (
            <section className="side-card" aria-labelledby="latest-title">
              <p id="latest-title" className="side-title">
                Just added
              </p>
              <ol className="rank-list">
                {latest.map((i) => (
                  <li key={i.slug}>
                    <Link href={`/incidents/${i.slug}`} className="rank-item latest-item no-underline" data-lfm-nav="sidebar-latest">
                      <span className="min-w-0">
                        <span className="rank-meta">
                          <Avatar name={i.company} size={16} />
                          {i.company} · {i.year}
                        </span>
                        <span className="rank-title">{i.belief ?? i.title}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
              <a href="/random" className="side-more" data-lfm-nav="sidebar-random">
                Surprise me: a random incident →
              </a>
            </section>
          )}

          {longest.length > 0 && (
            <section className="side-card" aria-labelledby="longest-title">
              <p id="longest-title" className="side-title">
                Longest outages
              </p>
              <ol className="rank-list">
                {longest.map((i, n) => (
                  <li key={i.slug}>
                    <Link href={`/incidents/${i.slug}`} className="rank-item no-underline" data-lfm-nav="sidebar-longest">
                      <span className="rank-n tnum">{n + 1}</span>
                      <span className="min-w-0">
                        <span className="rank-meta">
                          <Avatar name={i.company} size={16} />
                          {i.company} · {i.year}
                        </span>
                        <span className="rank-title">{i.title}</span>
                      </span>
                      <span className="rank-val tnum">{formatTimeLost(i.durationMin)}</span>
                    </Link>
                  </li>
                ))}
              </ol>
              <p className="rank-note">Only incidents whose source states a duration.</p>
              <Link href="/timeline" className="side-more" data-lfm-nav="sidebar-timeline">
                Every incident on the timeline →
              </Link>
            </section>
          )}

          <section className="side-card side-card-soft" aria-labelledby="sub-title">
            <p id="sub-title" className="side-title">
              Get the next one
            </p>
            <p className="side-text">New write-ups land as their postmortems come out. RSS, no signup.</p>
            <Link href="/subscribe" className="btn btn-solid side-btn no-underline" data-lfm-nav="sidebar-subscribe">
              Subscribe
            </Link>
          </section>
        </aside>
      </ArchiveFilter>
    </>
  );
}
