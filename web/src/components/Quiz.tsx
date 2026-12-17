"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { track } from "@/lib/track";

export type QuizQuestion = {
  slug: string;
  company: string;
  year: number;
  belief: string;
  answer: string;
  options: Array<{ slug: string; name: string }>;
  rule: string;
};

const ROUND = 10;

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function Quiz({ questions }: { questions: QuizQuestion[] }) {
  // Static HTML shows the first ten; the browser reshuffles after load.
  const [round, setRound] = useState(() => questions.slice(0, ROUND));
  const [n, setN] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const restart = () => {
    setRound(shuffle(questions).slice(0, ROUND));
    setN(0);
    setPicked(null);
    setScore(0);
  };

  useEffect(restart, [questions]);

  const q = round[n];

  if (!q) {
    const text = `I got ${score}/${round.length} on "Guess the root cause", a quiz built from real production outage postmortems.`;
    const url = "https://www.learnfrommistakes.in/quiz";
    return (
      <section className="quiz-card quiz-done mt-10">
        <p className="quiz-k">Your score</p>
        <p className="quiz-score tnum">
          {score} / {round.length}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" className="btn btn-solid" onClick={restart}>
            Play again
          </button>
          <a
            className="btn no-underline"
            href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noreferrer"
            data-lfm-share="quiz"
          >
            Share on X
          </a>
          <a
            className="btn no-underline"
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noreferrer"
            data-lfm-share="quiz"
          >
            Share on LinkedIn
          </a>
        </div>
      </section>
    );
  }

  const choose = (slug: string) => {
    if (picked) return;
    setPicked(slug);
    if (slug === q.answer) setScore((s) => s + 1);
    track("quiz_answered", { question: n + 1, correct: slug === q.answer, slug: q.slug });
  };

  return (
    <section className="quiz-card mt-10" aria-live="polite">
      <div className="quiz-top">
        <span className="quiz-k">
          Question {n + 1} of {round.length}
        </span>
        <span className="quiz-k tnum">Score {score}</span>
      </div>
      <div className="quiz-bar" aria-hidden="true">
        <span style={{ width: `${(n / round.length) * 100}%` }} />
      </div>

      <p className="quiz-meta">
        {q.company} · {q.year}
      </p>
      <p className="quiz-belief">{q.belief}</p>
      <p className="quiz-ask">What actually went wrong?</p>

      <div className="quiz-options">
        {q.options.map((o) => {
          const state = !picked ? "" : o.slug === q.answer ? " right" : o.slug === picked ? " wrong" : " dim";
          return (
            <button key={o.slug} type="button" className={`quiz-opt${state}`} onClick={() => choose(o.slug)} disabled={!!picked}>
              {o.name}
            </button>
          );
        })}
      </div>

      {picked && (
        <div className="quiz-reveal">
          <p className="quiz-verdict">{picked === q.answer ? "Correct." : `It was: ${q.options.find((o) => o.slug === q.answer)?.name}.`}</p>
          {q.rule && (
            <p className="quiz-rule">
              <b>The lesson:</b> {q.rule}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-solid"
              onClick={() => {
                if (n + 1 >= round.length) track("quiz_finished", { score, total: round.length });
                setN((x) => x + 1);
                setPicked(null);
              }}
            >
              {n + 1 < round.length ? "Next question →" : "See my score"}
            </button>
            <Link href={`/incidents/${q.slug}`} className="btn no-underline" data-lfm-nav="quiz-story">
              Read the story
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
