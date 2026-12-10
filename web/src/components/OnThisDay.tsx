"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { DayItem } from "@/lib/onthisday";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const key = (d: Date) => `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const label = (k: string) => `${MON[Number(k.slice(0, 2)) - 1]} ${Number(k.slice(3))}`;

/**
 * Home sidebar card. The site is static, so "today" is worked out in the
 * reader's browser; if nothing happened today it shows the next date that has
 * something.
 */
export function OnThisDay() {
  const [state, setState] = useState<{ day: string; today: boolean; items: DayItem[] } | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const res = await fetch("/on-this-day.json");
        if (!res.ok) return;
        const index: Record<string, DayItem[]> = await res.json();
        const now = new Date();
        for (let n = 0; n < 366; n++) {
          const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
          const k = key(d);
          if (index[k]?.length) {
            if (live) setState({ day: k, today: n === 0, items: index[k] });
            return;
          }
        }
      } catch {
        // The card is a nicety; without it the sidebar is still complete.
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  if (!state) return null;
  const thisYear = new Date().getFullYear();

  return (
    <section className="side-card" aria-labelledby="otd-title">
      <p id="otd-title" className="side-title">
        {state.today ? `On this day · ${label(state.day)}` : `Coming up · ${label(state.day)}`}
      </p>
      <ol className="rank-list">
        {state.items.slice(0, 3).map((i) => (
          <li key={i.slug}>
            <Link href={`/incidents/${i.slug}`} className="rank-item latest-item no-underline" data-lfm-nav="sidebar-otd">
              <span className="min-w-0">
                <span className="rank-meta">
                  {i.company} · {i.year} · {thisYear - i.year === 0 ? "this year" : `${thisYear - i.year} yr ago`}
                </span>
                <span className="rank-title">{i.title}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <Link href="/on-this-day" className="side-more" data-lfm-nav="sidebar-otd-all">
        Every date in the archive →
      </Link>
    </section>
  );
}
