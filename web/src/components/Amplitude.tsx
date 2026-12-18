"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { TRACK_EVENT, shouldTrack, type TrackDetail, type TrackProps } from "@/lib/track";

const API_KEY = process.env.NEXT_PUBLIC_AMPLITUDE_API_KEY;
/**
 * `next dev` prints events to the console instead of sending them, key or no
 * key, so localhost clicks never land in the real project's numbers.
 */
const DEV_LOG = process.env.NODE_ENV === "development";
const ENABLED = Boolean(API_KEY) || DEV_LOG;

/**
 * Behavioural analytics, loaded only when a key is configured.
 *
 * There is no login here, so Amplitude identifies visitors by a random
 * deviceId in localStorage. That counts distinct browsers, not distinct
 * people — same person on phone and laptop is two, and clearing storage
 * makes a third. Fine for relative comparisons, wrong for headcount.
 *
 * The SDK is the heaviest thing on an otherwise static page, so it is
 * imported dynamically after first paint: the article renders and becomes
 * readable before any analytics code is fetched. Events raised before it
 * arrives are queued, not lost. With no key set in production, this
 * component costs one `if` and ships nothing.
 *
 * Events, each answering a question worth asking:
 *   page_viewed      — which pages get opened at all (kind groups them)
 *   post_opened      — which story someone chose, and from which list
 *   read_progress    — how far into a story people get (25/50/75/100)
 *   share_clicked    — copy link, native share, X, LinkedIn
 *   signup_submitted — email signups, and whether they went through
 *   quiz_answered / quiz_finished — is the quiz played, and to the end
 *   nav_clicked      — header, sidebar and collection navigation
 *   outbound_click   — does anyone leave for X or GitHub
 *   filter_applied   — what people look for in the archive (debounced)
 * Web vitals, sessions and referrer/UTM attribution come from the SDK.
 */
export function Amplitude() {
  const pathname = usePathname();

  // Automated browsers and opted-out visits never load the SDK (lib/track).
  useEffect(() => {
    if (!ENABLED || !shouldTrack()) return;
    load();
    const offs = [wireClicks(), wireFilters(), wireTrack()];
    return () => offs.forEach((off) => off());
  }, []);

  /* A route change is a new page view — including client-side navigations,
     which don't reload the document and so fire nothing on their own. */
  useEffect(() => {
    if (!ENABLED || !shouldTrack()) return;
    send("page_viewed", { path: pathname, kind: kindOf(pathname), referrer: document.referrer || null });
    const story = /^\/incidents\/([^/]+)\/?$/.exec(pathname);
    return story ? watchReading(story[1]) : undefined;
  }, [pathname]);

  return null;
}

/* ------------------------------------------------------------------ sink */

type Sink = (name: string, props: TrackProps) => void;

let sink: Sink | null = null;
let loading = false;
const queue: Array<[string, TrackProps]> = [];

function send(name: string, props: TrackProps) {
  if (sink) sink(name, props);
  else queue.push([name, props]);
}

function ready(s: Sink) {
  sink = s;
  for (const [name, props] of queue.splice(0)) s(name, props);
}

function load() {
  if (loading) return;
  loading = true;
  if (DEV_LOG || !API_KEY) {
    ready((name, props) => console.info(`[lfm] ${name}`, JSON.stringify(props)));
    return;
  }
  const key = API_KEY;
  void import("@amplitude/analytics-browser").then((amplitude) => {
    amplitude.init(key, {
      // Nobody to identify, so device-scoped only. Attribution keeps the
      // referrer and UTM tags that brought someone in on later events.
      autocapture: {
        attribution: true,
        sessions: true,
        webVitals: true,
        pageViews: false,
        formInteractions: false,
        fileDownloads: false,
        elementInteractions: false,
      },
    });
    ready((name, props) => {
      amplitude.track(name, props);
    });
  });
}

/* --------------------------------------------------------------- helpers */

/** "/" -> "home", "/patterns" -> "patterns", "/incidents/x" -> "incidents/*". */
function kindOf(path: string): string {
  const [first, second] = path.split("/").filter(Boolean);
  if (!first) return "home";
  return second ? `${first}/*` : first;
}

const MILESTONES = [25, 50, 75, 100];

/**
 * How far into a story someone gets, measured against the article body so the
 * read-next list and footer don't count as reading. Each milestone fires once
 * per view, with seconds since the page opened: a two-second fling to the
 * bottom and a four-minute read both reach 100, and only the time tells them
 * apart.
 */
function watchReading(slug: string): () => void {
  const start = performance.now();
  const hit = new Set<number>();
  let frame = 0;

  function stop() {
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    if (frame) cancelAnimationFrame(frame);
  }

  function check() {
    frame = 0;
    const body = document.querySelector<HTMLElement>("article .prose");
    if (!body) return;
    const rect = body.getBoundingClientRect();
    if (rect.height <= 0) return;
    const seen = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / rect.height)) * 100;
    for (const m of MILESTONES) {
      if (seen >= m && !hit.has(m)) {
        hit.add(m);
        send("read_progress", { slug, percent: m, seconds: Math.round((performance.now() - start) / 1000) });
      }
    }
    if (hit.size === MILESTONES.length) stop();
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(check);
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  schedule();
  return stop;
}

/**
 * One delegated listener for every link on the site. Capture phase, so it runs
 * before Next's router swallows the click on internal navigations.
 *
 * Stories are recognised by their /incidents/<slug> URL, so every list counts
 * without each one opting in; `data-lfm-nav` names the list it came from.
 * Share links carry `data-lfm-share` so they count as shares, not exits.
 */
function wireClicks(): () => void {
  const onClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement | null)?.closest?.("a");
    const href = a?.getAttribute("href");
    if (!a || !href) return;

    let url: URL;
    try {
      url = new URL(href, location.href);
    } catch {
      return;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") return;

    const from = location.pathname;
    const label = (a.textContent ?? "").trim().slice(0, 80);

    const share = a.dataset.lfmShare;
    if (share) {
      send("share_clicked", { target: share, method: url.host.replace(/^www\./, ""), from_path: from });
      return;
    }

    // Leaving the site — X, GitHub, a postmortem source.
    if (url.host !== location.host) {
      send("outbound_click", { host: url.host, href: url.href, label, from_path: from });
      return;
    }

    const story = /^\/incidents\/([^/]+)\/?$/.exec(url.pathname);
    if (story) {
      send("post_opened", { slug: story[1], via: a.dataset.lfmNav ?? null, from_path: from });
      return;
    }

    const nav = a.dataset.lfmNav;
    if (nav) send("nav_clicked", { to: nav, href: url.pathname, label, from_path: from });
  };
  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
}

/**
 * The archive filter dispatches `lfm:filter` (already debounced) rather than
 * importing the SDK itself, so the filter stays analytics-free.
 */
function wireFilters(): () => void {
  const onFilter = (e: Event) => {
    const f = (e as CustomEvent<Record<string, string | number | null>>).detail;
    const set = Object.entries(f).filter(([, v]) => v !== null && v !== "");
    if (set.length > 0) send("filter_applied", Object.fromEntries(set));
  };
  window.addEventListener("lfm:filter", onFilter);
  return () => window.removeEventListener("lfm:filter", onFilter);
}

/** Events components raise through `track()` in lib/track. */
function wireTrack(): () => void {
  const onTrack = (e: Event) => {
    const { name, props } = (e as CustomEvent<TrackDetail>).detail;
    send(name, props);
  };
  window.addEventListener(TRACK_EVENT, onTrack);
  return () => window.removeEventListener(TRACK_EVENT, onTrack);
}
