import { allIncidents } from "@/lib/content";

export type DayItem = { slug: string; company: string; year: number; title: string };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const monthName = (m: number) => MONTHS[m - 1] ?? "";

/** "MM-DD" -> incidents that happened that day, oldest first. Only full dates count. */
export function dayIndex(): Record<string, DayItem[]> {
  const out: Record<string, DayItem[]> = {};
  for (const i of allIncidents()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date)) continue;
    const key = i.date.slice(5);
    (out[key] ??= []).push({ slug: i.slug, company: i.company, year: i.year, title: i.belief ?? i.title });
  }
  for (const list of Object.values(out)) list.sort((a, b) => a.year - b.year);
  return out;
}
