import type { Metadata } from "next";
import { allIncidents } from "@/lib/content";
import { allPatterns } from "@/lib/patterns";
import { Quiz, type QuizQuestion } from "@/components/Quiz";
import { OG_BASE, TWITTER_BASE, withFeed } from "@/lib/site";

const title = "Guess the root cause: a quiz on real production outages";
const description = "Read what the engineers believed, then guess what actually broke. Every question is a real incident, explained from its postmortem.";

export const metadata: Metadata = {
  title,
  description,
  alternates: withFeed("/quiz"),
  openGraph: { ...OG_BASE, url: "/quiz", title, description, images: ["/opengraph-image"] },
  twitter: { ...TWITTER_BASE, title, description },
};

/** Too broad to be a useful answer: a third of the archive carries them. */
const BROAD = new Set(["software-bug", "security"]);

/** Small deterministic hash so each question's wrong options are stable between builds. */
function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

function questions(): QuizQuestion[] {
  const patterns = allPatterns().filter((p) => !BROAD.has(p.slug));
  const rank = new Map(patterns.map((p, n) => [p.slug, n]));
  const pool = patterns.slice(0, 14);
  const out: QuizQuestion[] = [];
  for (const i of allIncidents()) {
    if (!i.belief) continue;
    const mine = i.topics.filter((t) => rank.has(t)).sort((a, b) => rank.get(a)! - rank.get(b)!);
    const answer = mine[0];
    if (!answer) continue;
    // Wrong options never carry any of this incident's own tags, so no wrong option is secretly right.
    const wrong = pool.filter((p) => !i.topics.includes(p.slug));
    if (wrong.length < 2) continue;
    const h = hash(i.slug);
    const a = wrong[h % wrong.length];
    const b = wrong[(h >>> 8) % wrong.length] === a ? wrong[(h % wrong.length + 1) % wrong.length] : wrong[(h >>> 8) % wrong.length];
    const options = [answer, a.slug, b.slug].map((slug) => ({ slug, name: patterns.find((p) => p.slug === slug)!.name }));
    out.push({
      slug: i.slug,
      company: i.company,
      year: i.year,
      belief: i.belief,
      answer,
      options: options.sort((x, y) => hash(i.slug + x.slug) - hash(i.slug + y.slug)),
      rule: i.rule,
    });
  }
  return out;
}

export default function QuizPage() {
  const qs = questions();
  return (
    <div className="wrap py-12 sm:py-16">
      <header className="page-head">
        <p className="eyebrow">Quiz</p>
        <h1>Guess the root cause</h1>
        <p className="page-lede">
          Each card is a real incident: what the engineers believed was safe. Pick the failure pattern behind it. Ten
          questions, drawn from {qs.length}.
        </p>
      </header>
      <Quiz questions={qs} />
    </div>
  );
}
