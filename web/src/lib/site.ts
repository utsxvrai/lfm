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
