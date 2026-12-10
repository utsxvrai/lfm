"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";

export type FeaturedStory = {
  slug: string;
  kind: string;
  company: string;
  date: string;
  year: number;
  readingTime: number;
  title: string;
  dek: string;
};

const INTERVAL_MS = 7000;

/**
 * The hero's "Start here" section: a heading with arrows, one story card, and
 * numbered tabs underneath. Rotates on a timer that pauses while the reader
 * hovers or focuses it; with reduced motion it never auto-advances.
 */
export function FeaturedCarousel({ stories }: { stories: FeaturedStory[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (paused || still || stories.length < 2) return;
    const t = window.setTimeout(() => setI((n) => (n + 1) % stories.length), INTERVAL_MS);
    return () => window.clearTimeout(t);
  }, [i, paused, still, stories.length]);

  const s = stories[i];
  if (!s) return null;
  const go = (n: number) => setI((n + stories.length) % stories.length);

  return (
    <section
      className={`start-here k-${s.kind}${paused || still ? " is-paused" : ""}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-labelledby="start-title"
    >
      <div className="start-head">
        <div>
          <h2 id="start-title" className="start-title">
            Start here
          </h2>
          <p className="start-hint">{stories.length} famous outages to begin with</p>
        </div>
        <div className="start-arrows">
          <button type="button" onClick={() => go(i - 1)} aria-label="Previous story">
            ←
          </button>
          <button type="button" onClick={() => go(i + 1)} aria-label="Next story">
            →
          </button>
        </div>
      </div>

      <Link
        key={s.slug}
        href={`/incidents/${s.slug}`}
        className="start-card no-underline"
        data-lfm-nav="hero-featured"
        aria-live={paused ? "polite" : "off"}
      >
        <span className="start-meta">
          <Avatar name={s.company} size={28} />
          <b>{s.company}</b>
          <span aria-hidden="true">·</span>
          <span className="tnum">{s.date}</span>
          <span className="start-kind">{s.kind.replace(/-/g, " ")}</span>
        </span>
        <span className="start-story-title">{s.title}</span>
        <span className="start-dek">{s.dek}</span>
        <span className="start-foot">
          <span className="start-cta">Read the story →</span>
          <span className="tnum">{s.readingTime} min read</span>
        </span>
      </Link>

      <div className="start-tabs">
        {stories.map((x, n) => (
          <button
            key={x.slug}
            type="button"
            className={`start-tab${n === i ? " on" : ""}`}
            onClick={() => go(n)}
            aria-label={`Show ${x.company} ${x.year}`}
            aria-current={n === i}
          >
            {n === i && <span key={`${x.slug}-${i}`} className="start-progress" aria-hidden="true" />}
            <span className="start-num tnum">{String(n + 1).padStart(2, "0")}</span>
            <span className="start-co">{x.company}</span>
            <span className="start-yr tnum">{x.year}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
