import type { Metadata } from "next";
import { CopyField } from "@/components/CopyField";
import { EmailSignup } from "@/components/EmailSignup";
import { OG_BASE, SITE, TWITTER_BASE, withFeed } from "@/lib/site";

export const metadata: Metadata = {
  title: "Subscribe",
  description: "Get one production outage a week by email, in your RSS reader, or on X.",
  alternates: withFeed("/subscribe"),
  openGraph: { ...OG_BASE, url: "/subscribe", title: "Subscribe — Learn From Mistakes", images: ["/opengraph-image"] },
  twitter: TWITTER_BASE,
};

const FEED_URL = `${SITE}/feed.xml`;

const READERS = [
  { name: "Feedly", href: `https://feedly.com/i/subscription/feed/${encodeURIComponent(FEED_URL)}` },
  { name: "Inoreader", href: `https://www.inoreader.com/?add_feed=${encodeURIComponent(FEED_URL)}` },
];

export default function SubscribePage() {
  return (
    <div className="wrap py-12 sm:py-16">
      <header className="page-head">
        <p className="eyebrow">Subscribe</p>
        <h1>Get the next one when it&apos;s written</h1>
        <p className="page-lede">
          New incidents land here as their postmortems come out. Get them by email, RSS, or on X.
        </p>
      </header>

      <div className="mt-10">
        <EmailSignup source="subscribe-page" />
      </div>

      <section className="sub-card mt-4" aria-labelledby="rss-title">
        <h2 id="rss-title" className="section-title">
          RSS
        </h2>
        <p className="dimmer mt-1 text-[0.95rem]">
          Paste this link into any RSS reader. Each new write-up shows up with the full post.
        </p>
        <div className="mt-4">
          <CopyField value={FEED_URL} label="RSS feed URL" />
        </div>
        <p className="mt-4 text-[0.9rem] dimmer">
          Or add it in one click:{" "}
          {READERS.map((r, n) => (
            <span key={r.name}>
              {n > 0 && " · "}
              <a href={r.href} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                {r.name}
              </a>
            </span>
          ))}
        </p>
      </section>

      <section className="sub-card mt-4" aria-labelledby="x-title">
        <h2 id="x-title" className="section-title">
          X
        </h2>
        <p className="dimmer mt-1 text-[0.95rem]">New posts and the occasional thread on why things break.</p>
        <a href="https://x.com/utsxvrai" target="_blank" rel="noreferrer" className="btn mt-4 no-underline">
          Follow @utsxvrai
        </a>
      </section>
    </div>
  );
}
