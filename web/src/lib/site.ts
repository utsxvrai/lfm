/**
 * The one public origin. The apex domain 308-redirects here, so canonicals,
 * the sitemap, the feed and share links all use www to avoid pointing at a
 * redirect.
 */
export const SITE = "https://www.learnfrommistakes.in";

const FEED = { "application/rss+xml": [{ url: "/feed.xml", title: "Learn From Mistakes" }] };

/**
 * Next replaces `alternates` wholesale per page, so a page that sets its own
 * canonical would drop the layout's RSS link. Use this instead of a bare
 * `{ canonical }` to keep feed autodiscovery on every page.
 */
export function withFeed(canonical: string) {
  return { canonical, types: FEED };
}

export const FEED_ALTERNATES = { types: FEED };

/**
 * Per-page `openGraph` / `twitter` objects replace the layout's rather than
 * merging, so pages spread these in to keep type, site name and creator.
 */
export const OG_BASE = { type: "website" as const, siteName: "Learn From Mistakes" };
export const TWITTER_BASE = { card: "summary_large_image" as const, creator: "@utsxvrai" };

/** Meta descriptions get cut around 160 characters; trim at a word boundary. */
export function clip(text: string, max = 158): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.]$/, "")}…`;
}
