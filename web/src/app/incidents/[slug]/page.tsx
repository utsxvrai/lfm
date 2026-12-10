import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allIncidents, incidentBySlug, incidentNeighbours, formatTimeLost, relatedIncidents } from "@/lib/content";
import { Avatar } from "@/components/Avatar";
import { Toc } from "@/components/Toc";
import { ShareButtons } from "@/components/ShareButtons";
import { prettyDate } from "@/components/ArchiveRow";
import { patternName, patternBySlug } from "@/lib/patterns";
import { SITE, TWITTER_BASE, clip, withFeed } from "@/lib/site";
import { companyHref } from "@/lib/companies";
import { LessonCard } from "@/components/LessonCard";
import { EmailSignup } from "@/components/EmailSignup";
import { NextStoryBar } from "@/components/NextStoryBar";
import { IncidentTimeline } from "@/components/IncidentTimeline";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return allIncidents().map((i) => ({ slug: i.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = incidentBySlug(slug);
  if (!post) return {};
  return {
    // People search "<company> outage <year>": put those words first, the story after.
    title: { absolute: `${post.company} ${KIND_NOUN[post.kind] ?? "incident"}, ${monthYear(post.date)}: ${post.title}` },
    description: clip(post.dek),
    alternates: withFeed(`/incidents/${post.slug}`),
    openGraph: {
      title: post.belief ?? post.title,
      description: post.dek,
      type: "article",
      url: `/incidents/${post.slug}`,
      siteName: "Learn From Mistakes",
      publishedTime: post.published ?? undefined,
      authors: ["https://x.com/utsxvrai"],
    },
    twitter: { ...TWITTER_BASE, title: post.belief ?? post.title, description: clip(post.dek, 200) },
  };
}

const KIND_NOUN: Record<string, string> = {
  outage: "outage",
  "security-breach": "breach",
  "data-loss": "data loss",
  "financial-loss": "trading loss",
  bug: "bug",
};

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthYear = (d: string) => {
  const [y, m] = d.split("-");
  return m ? `${MON[Number(m) - 1]} ${y}` : y;
};

function breadcrumbLd(post: NonNullable<ReturnType<typeof incidentBySlug>>) {
  const first = post.topics[0];
  const items = [
    { name: "Stories", item: SITE },
    ...(first ? [{ name: patternName(first), item: `${SITE}/patterns/${first}` }] : []),
    { name: post.title, item: `${SITE}/incidents/${post.slug}` },
  ];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((x, n) => ({ "@type": "ListItem", position: n + 1, ...x })),
  };
}

function articleLd(post: NonNullable<ReturnType<typeof incidentBySlug>>) {
  const url = `${SITE}/incidents/${post.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.dek,
    datePublished: post.published ?? undefined,
    author: { "@type": "Person", "@id": `${SITE}/#author`, name: "Utsav Rai", url: "https://x.com/utsxvrai" },
    isPartOf: { "@id": `${SITE}/#website` },
    dateModified: post.published ?? undefined,
    publisher: { "@id": `${SITE}/#org` },
    image: `${url}/opengraph-image`,
    mainEntityOfPage: url,
    about: { "@type": "Organization", name: post.company },
    citation: post.sources,
  };
}

/**
 * Question-and-answer pairs AI answer engines can lift directly. Every answer
 * is a field we already publish on the page (dek, belief, rule, duration).
 */
function faqLd(post: NonNullable<ReturnType<typeof incidentBySlug>>) {
  const noun = KIND_NOUN[post.kind] ?? "incident";
  const when = monthYear(post.date);
  const qa: Array<[string, string]> = [[`What caused the ${post.company} ${noun} in ${when}?`, post.dek]];
  if (post.belief) qa.push([`What did ${post.company}'s engineers believe was safe?`, post.belief]);
  if (post.durationMin) {
    qa.push([`How long did the ${post.company} ${noun} last?`, `About ${formatTimeLost(post.durationMin)}, according to the primary source.`]);
  }
  if (post.rule) qa.push([`What is the lesson from the ${post.company} ${noun}?`, post.rule]);
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: qa.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default async function IncidentPage({ params }: Props) {
  const { slug } = await params;
  const post = incidentBySlug(slug);
  if (!post) notFound();

  const { newer, older } = incidentNeighbours(slug);
  const duration = formatTimeLost(post.durationMin);
  const showToc = post.toc.length >= 3;
  const pattern = post.topics.length ? patternBySlug(post.topics[0]) : undefined;
  const related = relatedIncidents(slug, 3);

  return (
    <div className="article-grid">
      <aside className="article-left" aria-label="Incident facts">
        <dl className="info-card">
          <div className="flex items-center gap-2">
            <Avatar name={post.company} size={22} />
            <Link href={companyHref(post.company)} className="font-semibold no-underline hover:underline">
              {post.company}
            </Link>
          </div>
          <p className="dimmer tnum text-[0.85rem]">
            {prettyDate(post.date)}
            {duration && <> · lasted {duration}</>}
          </p>
          {post.impact && (
            <div className="mt-2">
              <dt className="label">Impact</dt>
              <dd>{post.impact}</dd>
            </div>
          )}
          {post.stack.length > 0 && (
            <div className="mt-2">
              <dt className="label">Stack</dt>
              <dd className="mono text-[0.82rem]">{post.stack.join(" · ")}</dd>
            </div>
          )}
        </dl>
        <div>
          <p className="rail-section-title">Primary source</p>
          <a href={post.postmortem} target="_blank" rel="noreferrer" className="text-[0.88rem] underline underline-offset-2 break-words">
            {hostOf(post.postmortem)}
          </a>
        </div>
        <ShareButtons title={post.belief ?? post.title} path={`/incidents/${post.slug}`} />
      </aside>

      <article className="wrap in-grid py-10 sm:py-14">
        <script
          type="application/ld+json"
          // Static, build-time data from our own frontmatter; `<` is escaped so it can't close the tag.
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([articleLd(post), breadcrumbLd(post), faqLd(post)]).replace(/</g, "\\u003c"),
          }}
        />
        <Link href="/" className="text-[0.85rem] dimmer no-underline hover:underline">
          ← All stories
        </Link>

        <header className="mt-6">
          <div className="flex flex-wrap gap-1.5">
            <Link href={`/?kind=${post.kind}`} className="chip chip-accent no-underline">
              {post.kind.replace(/-/g, " ")}
            </Link>
            {post.topics.map((t) => (
              <Link key={t} href={`/patterns/${t}`} className="chip no-underline" title={`Every ${patternName(t).toLowerCase()} incident`}>
                {patternName(t)}
              </Link>
            ))}
          </div>

          {post.belief && <p className="post-belief mt-5">{post.belief}</p>}
          <h1 className={`post-title ${post.belief ? "mt-2" : "mt-4"}`}>{post.title}</h1>
          {post.dek && <p className="post-dek mt-3">{post.dek}</p>}

          <div className="byline mt-7">
            <Avatar name="Utsav Rai" size={40} />
            <div className="min-w-0">
              <p className="byline-name">
                <a href="https://x.com/utsxvrai" target="_blank" rel="noreferrer" className="no-underline hover:underline">
                  Utsav Rai
                </a>
              </p>
              <p className="byline-sub">
                {post.readingTime} min read · about {post.company}, {prettyDate(post.date)}
              </p>
            </div>
          </div>

          <dl className="info-card facts-inline mt-6">
            <div className="flex items-center gap-2">
              <Avatar name={post.company} size={22} />
              <Link href={companyHref(post.company)} className="font-semibold no-underline hover:underline">
                {post.company}
              </Link>
              <span className="dimmer tnum">· {prettyDate(post.date)}</span>
              {duration && <span className="dimmer tnum">· lasted {duration}</span>}
            </div>
            {post.impact && (
              <div className="mt-2">
                <dt className="label">Impact</dt>
                <dd>{post.impact}</dd>
              </div>
            )}
            {post.stack.length > 0 && (
              <div className="mt-2">
                <dt className="label">Stack</dt>
                <dd className="mono text-[0.82rem]">{post.stack.join(" · ")}</dd>
              </div>
            )}
          </dl>
          <ShareButtons title={post.belief ?? post.title} path={`/incidents/${post.slug}`} className="share-inline mt-5" />
          {showToc && (
            <details className="toc-inline mt-5">
              <summary>On this page</summary>
              <ol>
                {post.toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`}>{t.text}</a>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </header>

        <IncidentTimeline items={post.timeline} tz={post.timelineTz} postmortem={post.postmortem} />

        <div className="prose mt-10" dangerouslySetInnerHTML={{ __html: post.html }} />

        {post.rule && (
          <LessonCard rule={post.rule} company={post.company} year={post.year} path={`/incidents/${post.slug}`} />
        )}

        <EmailSignup source="article" />

        {related.length > 0 && (
          <section className="read-next mt-12" aria-labelledby="read-next-title">
            <h2 id="read-next-title" className="section-title">
              Read next
            </h2>
            <ol className="lesson-list mt-3">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link href={`/incidents/${r.slug}`} className="lesson no-underline" data-lfm-nav="read-next" data-lfm-post={r.slug}>
                    <span className="lesson-meta">
                      <Avatar name={r.company} size={20} />
                      <span className="co">{r.company}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tnum">{r.year}</span>
                    </span>
                    <span className="lesson-title">{r.belief ?? r.title}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}

        {pattern && pattern.incidents.length > 1 && (
          <Link href={`/patterns/${pattern.slug}`} className="more-like no-underline" data-lfm-nav="post-pattern">
            <span className="more-like-k">More like this</span>
            <span className="more-like-t">
              {pattern.name} — {pattern.incidents.length} incidents, {pattern.companies.length} companies →
            </span>
          </Link>
        )}

        <nav className="pager mt-8" aria-label="More stories">
          {older ? (
            <Link href={`/incidents/${older.slug}`} className="no-underline">
              <span className="dir">← Earlier · {older.company}, {older.year}</span>
              <span className="font-semibold leading-snug">{older.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {newer && (
            <Link href={`/incidents/${newer.slug}`} className="no-underline text-right">
              <span className="dir">Later · {newer.company}, {newer.year} →</span>
              <span className="font-semibold leading-snug">{newer.title}</span>
            </Link>
          )}
        </nav>
        {related[0] && (
          <NextStoryBar
            slug={related[0].slug}
            company={related[0].company}
            title={related[0].belief ?? related[0].title}
          />
        )}
      </article>

      {showToc ? <Toc toc={post.toc} /> : <span />}
    </div>
  );
}
