#!/usr/bin/env node
/**
 * Builds this week's email from the archive: one incident (the newest not yet
 * sent, or the slug you pass), plus what happened on dates in the coming week.
 *
 *   npm run newsletter              # next unsent incident
 *   npm run newsletter -- <slug>    # a specific one
 *
 * Writes an .html (paste into Gmail via "Insert" or send with any mail tool)
 * and a .txt next to it, then records the slug in newsletter-sent.json so the
 * next run picks a different story. Nothing is sent from here.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const here = dirname(fileURLToPath(import.meta.url));
const SITE = "https://www.learnfrommistakes.in";
const content = JSON.parse(readFileSync(join(here, "..", "src", "content.generated.json"), "utf8"));
const SENT = join(here, "newsletter-sent.json");
const OUT = join(homedir(), "Desktop", "lfm-newsletter");

const sent = existsSync(SENT) ? JSON.parse(readFileSync(SENT, "utf8")) : [];
const byNewest = [...content.incidents].sort(
  (a, b) => (b.published ?? "").localeCompare(a.published ?? "") || b.date.localeCompare(a.date),
);
const wanted = process.argv[2];
const pick = wanted ? content.incidents.find((i) => i.slug === wanted) : byNewest.find((i) => !sent.includes(i.slug));
if (!pick) {
  console.error(wanted ? `No incident "${wanted}"` : "Every incident has been sent. Pass a slug to resend one.");
  process.exit(1);
}

// Dates in the next 7 days that have incidents, for a short "this week in outages" list.
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const today = new Date();
const week = [];
for (let n = 0; n < 7; n++) {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
  const key = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  for (const i of content.incidents) {
    if (i.slug !== pick.slug && /^\d{4}-\d{2}-\d{2}$/.test(i.date) && i.date.slice(5) === key) {
      week.push({ label: `${MON[d.getMonth()]} ${d.getDate()}, ${i.year}`, i });
    }
  }
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const url = (i) => `${SITE}/incidents/${i.slug}?utm_source=newsletter&utm_medium=email`;
const subject = pick.belief ?? `${pick.company}, ${pick.year}: ${pick.title}`;

const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f6f6f4;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#111">
<div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e5e5e5;border-radius:12px;padding:28px">
<p style="margin:0;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#c62f35;font-weight:700">Learn From Mistakes · this week's outage</p>
<h1 style="margin:12px 0 8px;font-family:Georgia,serif;font-size:24px;line-height:1.3">${esc(pick.belief ?? pick.title)}</h1>
<p style="margin:0 0 16px;font-size:13px;color:#707070">${esc(pick.company)} · ${esc(pick.date)}</p>
<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#333">${esc(pick.dek)}</p>
${pick.rule ? `<div style="margin:0 0 20px;padding:14px 16px;border-left:3px solid #1a8917;background:#f2f8f1;font-size:15px;line-height:1.55"><b>The lesson:</b> ${esc(pick.rule)}</div>` : ""}
<a href="${url(pick)}" style="display:inline-block;padding:10px 18px;background:#111;color:#fff;border-radius:999px;text-decoration:none;font-weight:600;font-size:14px">Read the full story →</a>
${week.length ? `<h2 style="margin:28px 0 8px;font-size:15px">This week in outage history</h2><ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.7">${week
  .slice(0, 5)
  .map(({ label, i }) => `<li><a href="${url(i)}" style="color:#1a8917">${esc(label)}: ${esc(i.company)}</a> · ${esc(i.belief ?? i.title)}</li>`)
  .join("")}</ul>` : ""}
<p style="margin:28px 0 0;font-size:12px;color:#8c8c8c;line-height:1.6">You're getting this because you subscribed at learnfrommistakes.in. Reply "unsubscribe" and you won't get another.</p>
</div></body></html>`;

const text = [
  subject,
  "",
  `${pick.company} · ${pick.date}`,
  "",
  pick.dek,
  "",
  pick.rule ? `The lesson: ${pick.rule}` : "",
  "",
  `Read the full story: ${url(pick)}`,
  "",
  ...(week.length ? ["This week in outage history:", ...week.slice(0, 5).map(({ label, i }) => `- ${label}: ${i.company}. ${url(i)}`), ""] : []),
  'Reply "unsubscribe" and you won\'t get another.',
].join("\n");

mkdirSync(OUT, { recursive: true });
const stamp = today.toISOString().slice(0, 10);
writeFileSync(join(OUT, `${stamp}-${pick.slug}.html`), html);
writeFileSync(join(OUT, `${stamp}-${pick.slug}.txt`), text);
if (!sent.includes(pick.slug)) writeFileSync(SENT, JSON.stringify([...sent, pick.slug], null, 2) + "\n");

console.log(`Subject: ${subject}`);
console.log(`Wrote ${join(OUT, `${stamp}-${pick.slug}.html`)} (+ .txt)`);
