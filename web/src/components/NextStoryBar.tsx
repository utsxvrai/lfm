"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Phones only (CSS hides it on wide screens): once the reader is a third of
 * the way in, a bar at the bottom offers the next story. It steps aside when
 * the "Read next" list is on screen, and stays gone once dismissed.
 */
export function NextStoryBar({ slug, company, title }: { slug: string; company: string; title: string }) {
  const [show, setShow] = useState(false);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const target = document.getElementById("read-next-title");
    const onScroll = () => {
      const doc = document.documentElement;
      const progress = window.scrollY / Math.max(1, doc.scrollHeight - window.innerHeight);
      const listVisible = target ? target.getBoundingClientRect().top < window.innerHeight : false;
      setShow(progress > 0.33 && !listVisible);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (closed) return null;

  return (
    <div className={`next-bar${show ? " on" : ""}`} aria-hidden={!show}>
      <Link
        href={`/incidents/${slug}`}
        className="next-bar-link no-underline"
        data-lfm-nav="next-bar"
        tabIndex={show ? 0 : -1}
      >
        <span className="next-bar-k">Next · {company}</span>
        <span className="next-bar-t">{title}</span>
      </Link>
      <button
        type="button"
        className="next-bar-x"
        onClick={() => setClosed(true)}
        aria-label="Hide next story"
        tabIndex={show ? 0 : -1}
      >
        ×
      </button>
    </div>
  );
}
