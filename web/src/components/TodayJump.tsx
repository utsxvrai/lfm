"use client";

import { useEffect, useState } from "react";

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Points the reader at today's date, or the next date that has incidents. */
export function TodayJump({ days }: { days: string[] }) {
  const [target, setTarget] = useState<{ day: string; today: boolean } | null>(null);

  useEffect(() => {
    const now = new Date();
    const k = `${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const next = days.find((d) => d >= k) ?? days[0];
    if (!next) return;
    setTarget({ day: next, today: next === k });
    document.getElementById(`d-${next}`)?.classList.add("is-today");
  }, [days]);

  if (!target) return null;
  const label = `${MON[Number(target.day.slice(0, 2)) - 1]} ${Number(target.day.slice(3))}`;
  return (
    <a href={`#d-${target.day}`} className="btn btn-solid mt-6 no-underline">
      {target.today ? `Jump to today, ${label} ↓` : `Nothing today. Next: ${label} ↓`}
    </a>
  );
}
