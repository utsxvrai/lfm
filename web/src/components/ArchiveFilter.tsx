"use client";

import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ArchiveEntry } from "@/lib/content";
import { ArchiveRow } from "@/components/ArchiveRow";

type Filters = {
  q: string;
  kind: string | null;
  topic: string | null;
  company: string | null;
  year: number | null;
};

const EMPTY: Filters = { q: "", kind: null, topic: null, company: null, year: null };

/** Rows per "Show more" step. */
const PAGE = 40;

/** Filters live in the query string so a filtered view is a shareable link. */
function readUrl(): Filters {
  const p = new URLSearchParams(window.location.search);
  const year = Number(p.get("year"));
  return {
    q: p.get("q") ?? "",
    kind: p.get("kind"),
    topic: p.get("topic"),
    company: p.get("company"),
    year: Number.isInteger(year) && year > 1900 ? year : null,
  };
}

function writeUrl(f: Filters) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.kind) p.set("kind", f.kind);
  if (f.topic) p.set("topic", f.topic);
  if (f.company) p.set("company", f.company);
  if (f.year) p.set("year", String(f.year));
  const qs = p.toString();
  window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
}

/** Values sorted by how many entries carry them, so the useful options come first. */
function counted(entries: ArchiveEntry[], pick: (e: ArchiveEntry) => string[]): Array<[string, number]> {
  const map = new Map<string, number>();
  for (const e of entries) for (const v of pick(e)) map.set(v, (map.get(v) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

/** slug -> text the search matches but the page never shows; loaded on first query. */
type SearchIndex = Record<string, string>;

function matches(e: ArchiveEntry, f: Filters, names: Record<string, string>, extra: SearchIndex | null): boolean {
  if (f.kind && e.kind !== f.kind) return false;
  if (f.topic && !e.topics.includes(f.topic)) return false;
  if (f.company && e.company !== f.company) return false;
  if (f.year && e.year !== f.year) return false;
  if (f.q) {
    const topicText = e.topics.map((t) => `${t} ${names[t] ?? ""}`).join(" ");
    const hay = `${e.title} ${e.dek} ${e.company} ${topicText} ${extra?.[e.slug] ?? ""}`.toLowerCase();
    if (!f.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}

/** Companies shown first on the home feed, whatever the year. */
const FAMOUS = new Set([
  "Google",
  "Microsoft",
  "Amazon",
  "Meta",
  "Apple",
  "OpenAI",
  "Cloudflare",
  "GitHub",
  "Twitter",
  "Slack",
  "CrowdStrike",
]);

const pretty = (v: string) => v.replace(/-/g, " ");

function Select({
  label,
  value,
  options,
  onChange,
  className = "",
}: {
  className?: string;
  label: string;
  value: string | null;
  options: Array<[string, string]>;
  onChange: (v: string | null) => void;
}) {
  return (
    <select
      className={`filter-select${value ? " on" : ""} ${className}`}
      aria-label={label}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
    >
      <option value="">{label}</option>
      {options.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </select>
  );
}

/**
 * Owns the whole home grid: filter rail (wide screens) | feed | `children`
 * (the sidebar). The narrow-screen tabs and dropdowns render from the same
 * state, and CSS decides which set is visible.
 */
export function ArchiveFilter({
  entries,
  topicNames,
  header,
  children,
}: {
  entries: ArchiveEntry[];
  /** Display names for topic slugs ("config-change" -> "Bad config pushes"). */
  topicNames: Record<string, string>;
  header: ReactNode;
  children: ReactNode;
}) {
  const name = (t: string) => topicNames[t] ?? pretty(t);
  const [f, setF] = useState<Filters>(EMPTY);
  const [ready, setReady] = useState(false);
  // Rows rendered so far. Keeps the first paint (and the static HTML) small;
  // filters still search the whole archive.
  const [limit, setLimit] = useState(PAGE);
  const [extra, setExtra] = useState<SearchIndex | null>(null);

  // Read the URL after mount; the static HTML is rendered unfiltered.
  useEffect(() => {
    setF(readUrl());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    writeUrl(f);
    const t = window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent("lfm:filter", { detail: f }));
    }, 600);
    return () => window.clearTimeout(t);
  }, [f, ready]);

  useEffect(() => setLimit(PAGE), [f]);

  // Fetch the hidden search text the first time someone types.
  useEffect(() => {
    if (!f.q || extra) return;
    let live = true;
    fetch("/search-index.json")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: SearchIndex | null) => live && d && setExtra(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [f.q, extra]);

  const set = (patch: Partial<Filters>) => setF((prev) => ({ ...prev, ...patch }));

  // "/" focuses search, as on most developer sites.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      document.querySelector<HTMLInputElement>(".filter-search")?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const topics = useMemo(() => counted(entries, (e) => e.topics), [entries]);
  const kinds = useMemo(() => counted(entries, (e) => [e.kind]), [entries]);
  const companies = useMemo(
    () => counted(entries, (e) => [e.company]),
    [entries],
  );
  // Every year in the archive's span, so gaps are visible rather than hidden.
  const years = useMemo(() => {
    const n = new Map<number, number>();
    for (const e of entries) if (e.year) n.set(e.year, (n.get(e.year) ?? 0) + 1);
    if (n.size === 0) return [] as Array<[number, number]>;
    const hi = Math.max(...n.keys());
    const lo = Math.min(...n.keys());
    const out: Array<[number, number]> = [];
    for (let y = hi; y >= lo; y--) out.push([y, n.get(y) ?? 0]);
    return out;
  }, [entries]);
  const maxPerYear = Math.max(1, ...years.map(([, c]) => c));

  const shown = entries.filter((e) => matches(e, f, topicNames, extra));

  const pills: Array<{ label: string; clear: () => void }> = [];
  if (f.topic) pills.push({ label: name(f.topic), clear: () => set({ topic: null }) });
  if (f.year) pills.push({ label: String(f.year), clear: () => set({ year: null }) });
  if (f.kind) pills.push({ label: pretty(f.kind), clear: () => set({ kind: null }) });
  if (f.company) pills.push({ label: f.company, clear: () => set({ company: null }) });
  if (f.q) pills.push({ label: `“${f.q}”`, clear: () => set({ q: "" }) });

  // Household-name companies lead the feed regardless of year; everyone else
  // follows, grouped by year. Both parts stay newest-first.
  // Once any filter is on, the reader wants matches in date order, not a
  // "Big names" shelf.
  const big = pills.length ? [] : shown.filter((e) => FAMOUS.has(e.company));
  const rest = pills.length ? shown : shown.filter((e) => !FAMOUS.has(e.company));
  const ordered = [...big, ...rest];
  const visible = new Set(ordered.slice(0, limit));
  const hidden = ordered.length - visible.size;
  const groups: Array<{ key: string; label: string; items: ArchiveEntry[] }> = [];
  const bigShown = big.filter((e) => visible.has(e));
  if (bigShown.length) groups.push({ key: "big", label: "Big names", items: bigShown });
  for (const e of rest) {
    if (!visible.has(e)) continue;
    const last = groups[groups.length - 1];
    if (last && last.key === String(e.year)) last.items.push(e);
    else groups.push({ key: String(e.year), label: String(e.year), items: [e] });
  }

  return (
    <div className="home-grid">
      <aside className="filter-rail" aria-label="Filters">
        <div className="rail-list">
          <button type="button" className="rail-item" aria-pressed={!pills.length} onClick={() => setF(EMPTY)}>
            <span>All stories</span>
            <span className="n">{entries.length}</span>
          </button>
        </div>

        <section className="rail-half" aria-labelledby="rail-years">
          <p id="rail-years" className="rail-section-title">
            Year
          </p>
          <div className="rail-scroll rail-years">
            {years.map(([y, n]) => (
              <button
                key={y}
                type="button"
                className="year-item"
                aria-pressed={f.year === y}
                disabled={n === 0}
                onClick={() => set({ year: f.year === y ? null : y })}
              >
                <span className="tnum">{y}</span>
                <span className="year-bar" aria-hidden="true">
                  <span style={{ width: `${(n / maxPerYear) * 100}%` }} />
                </span>
                <span className="n">{n}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="rail-half" aria-labelledby="rail-topics">
          <p id="rail-topics" className="rail-section-title">
            Patterns
          </p>
          <div className="rail-scroll rail-tags">
            {topics.map(([t, n]) => (
              <button
                key={t}
                type="button"
                className="tag"
                aria-pressed={f.topic === t}
                onClick={() => set({ topic: f.topic === t ? null : t })}
              >
                {name(t)}
                <span className="n">{n}</span>
              </button>
            ))}
          </div>
        </section>
      </aside>

      <div className="min-w-0">
        {/* Server-rendered slots get their own keyed wrapper so React does not
            treat them as unkeyed siblings of this component's own children. */}
        <Fragment key="header">{header}</Fragment>

        <div className="narrow-filters">
          <div className="tabs mt-6" role="group" aria-label="Patterns">
            <button type="button" className="tab" aria-pressed={!f.topic} onClick={() => set({ topic: null })}>
              All
            </button>
            {topics.map(([t]) => (
              <button
                key={t}
                type="button"
                className="tab"
                aria-pressed={f.topic === t}
                onClick={() => set({ topic: f.topic === t ? null : t })}
              >
                {name(t)}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-bar">
          <input
            type="search"
            className="filter-search"
            placeholder="Search dns, failover, cloudflare, leap second…  ( / )"
            value={f.q}
            onChange={(e) => set({ q: e.target.value })}
            aria-label="Search the archive"
          />
          <div className="filter-selects">
            <Select
              className="narrow-only"
              label="Any year"
              value={f.year ? String(f.year) : null}
              options={years.filter(([, n]) => n > 0).map(([y, n]) => [String(y), `${y} (${n})`])}
              onChange={(v) => set({ year: v ? Number(v) : null })}
            />
            <Select
              label="Any kind"
              value={f.kind}
              options={kinds.map(([k, n]) => [k, `${pretty(k)} (${n})`])}
              onChange={(v) => set({ kind: v })}
            />
            {companies.length > 0 && (
              <Select
                label="Any company"
                value={f.company}
                options={companies.map(([c, n]) => [c, `${c} (${n})`])}
                onChange={(v) => set({ company: v })}
              />
            )}
          </div>
        </div>

        <div className="result-line">
          <span className="tnum">
            {shown.length} of {entries.length} stories
          </span>
          {pills.length > 0 && (
            <div className="active-pills">
              {pills.map((p) => (
                <button key={p.label} type="button" className="active-pill" onClick={p.clear} aria-label={`Remove filter ${p.label}`}>
                  {p.label}
                  <span className="x" aria-hidden="true">
                    ✕
                  </span>
                </button>
              ))}
              {f.topic && (
                <a href={`/patterns/${f.topic}`} className="pill-link" data-lfm-nav="filter-pattern">
                  See the pattern →
                </a>
              )}
              {pills.length > 1 && (
                <button type="button" onClick={() => setF(EMPTY)}>
                  Clear all
                </button>
              )}
            </div>
          )}
        </div>

        {groups.map((g) => (
          <section key={g.key} aria-labelledby={`g-${g.key}`}>
            <h2 id={`g-${g.key}`} className="year-head tnum">
              {g.label}
            </h2>
            <ol>
              {g.items.map((e) => (
                <li key={e.href}>
                  <ArchiveRow entry={e} position={ordered.indexOf(e) + 1} topicNames={topicNames} />
                </li>
              ))}
            </ol>
          </section>
        ))}

        {hidden > 0 && (
          <div className="show-more">
            <button type="button" className="btn" onClick={() => setLimit((n) => n + PAGE)}>
              Show {Math.min(PAGE, hidden)} more <span className="dimmer">· {hidden} left</span>
            </button>
          </div>
        )}

        {shown.length === 0 && (
          <div className="py-16 text-center">
            <p className="dimmer">Nothing matches those filters.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button type="button" className="btn" onClick={() => setF(EMPTY)}>
                Clear filters
              </button>
              <a href="/random" className="btn no-underline">
                Random incident
              </a>
            </div>
          </div>
        )}
      </div>

      <Fragment key="sidebar">{children}</Fragment>
    </div>
  );
}
