/**
 * Builds a day-by-day queue of X posts, one incident per day, from the synced
 * content. Nothing is posted — it prints markdown to copy into a scheduler.
 *
 *   node scripts/x-queue.mjs [days=30] [start=tomorrow, YYYY-MM-DD]
 *
 * A day on which an incident happened in an earlier year gets that incident as
 * an "on this day" post; other days take the next incident from a queue that
 * puts well-known companies first.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const { incidents } = JSON.parse(readFileSync(join(here, "..", "src", "content.generated.json"), "utf8"));

const SITE = "https://www.learnfrommistakes.in";
const FAMOUS = new Set(["Google", "Microsoft", "Amazon", "Meta", "Apple", "OpenAI", "Cloudflare", "GitHub", "Twitter", "Slack", "CrowdStrike"]);
const URL_LEN = 23; // X counts every link as 23 characters

const days = Number(process.argv[2] ?? 30);
// Default start is tomorrow in local time, written as a UTC midnight so the
// day arithmetic below never crosses a date line.
const localTomorrow = () => {
  const t = new Date(Date.now() + 864e5);
  return new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()));
};
const start = process.argv[3] ? new Date(`${process.argv[3]}T00:00:00Z`) : localTomorrow();

const queue = [...incidents].sort(
  (a, b) => Number(FAMOUS.has(b.company)) - Number(FAMOUS.has(a.company)) || b.date.localeCompare(a.date),
);
const used = new Set();

function post(i, onThisDay) {
  const lead = onThisDay ? `On this day in ${i.year}:\n\n` : "";
  const hook = i.belief ?? i.title;
  const tail = `\n\nWhat actually happened (${i.company}, ${i.year}), from the postmortem:\n`;
  const text = `${lead}${hook}${tail}${SITE}/incidents/${i.slug}`;
  const length = lead.length + hook.length + tail.length + URL_LEN;
  return { text, length };
}

const out = [`# LFM daily X queue`, ``, `${days} days from ${start.toISOString().slice(0, 10)}. Nothing here is posted automatically.`, ``];

for (let d = 0; d < days; d++) {
  const day = new Date(start.getTime() + d * 864e5);
  const iso = day.toISOString().slice(0, 10);
  const md = iso.slice(5);
  const anniversary = incidents.find((i) => !used.has(i.slug) && i.date.length === 10 && i.date.slice(5) === md && i.year < day.getUTCFullYear());
  const pick = anniversary ?? queue.find((i) => !used.has(i.slug));
  if (!pick) break;
  used.add(pick.slug);
  const { text, length } = post(pick, Boolean(anniversary));
  out.push(`## ${iso}${anniversary ? " · on this day" : ""}`, ``, "```", text, "```", `${length}/280 chars`, ``);
  if (length > 280) console.error(`over 280: ${pick.slug}`);
}

console.log(out.join("\n"));
