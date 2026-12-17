"use client";

import { useState } from "react";
import { SITE } from "@/lib/site";
import { track } from "@/lib/track";

/** The post's one-line rule as a quotable card: copy it, or post it on X. */
export function LessonCard({ rule, company, year, path }: { rule: string; company: string; year: number; path: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${SITE}${path}`;
  const quote = `${rule} (${company}, ${year})`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${quote}\n${url}`);
      track("share_clicked", { target: "lesson", method: "copy", from_path: path });
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked; the text is selectable */
    }
  }

  return (
    <aside className="lesson-card" aria-labelledby="lesson-card-k">
      <p id="lesson-card-k" className="lesson-card-k">
        The lesson
      </p>
      <blockquote className="lesson-card-q">{rule}</blockquote>
      <p className="lesson-card-src">
        From {company}, {year}
      </p>
      <div className="share-row mt-4">
        <button type="button" className="btn" onClick={copy}>
          {copied ? "Copied ✓" : "Copy lesson"}
        </button>
        <a
          className="btn no-underline"
          target="_blank"
          rel="noreferrer"
          data-lfm-share="lesson"
          href={`https://x.com/intent/post?text=${encodeURIComponent(quote)}&url=${encodeURIComponent(url)}`}
        >
          Post on X
        </a>
      </div>
    </aside>
  );
}
