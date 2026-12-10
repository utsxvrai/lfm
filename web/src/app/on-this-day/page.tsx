import type { Metadata } from "next";
import Link from "next/link";
import { dayIndex, monthName } from "@/lib/onthisday";
import { Avatar } from "@/components/Avatar";
import { JsonLd } from "@/components/JsonLd";
import { TodayJump } from "@/components/TodayJump";
import { collectionLd } from "@/lib/ld";
import { OG_BASE, TWITTER_BASE, withFeed } from "@/lib/site";

const title = "On this day in tech outages: famous incidents by date";
const description = "Famous production outages and security breaches, listed by the day of the year they happened. Each one explained from its postmortem.";

export const metadata: Metadata = {
  title,
  description,
  alternates: withFeed("/on-this-day"),
  openGraph: { ...OG_BASE, url: "/on-this-day", title, description, images: ["/opengraph-image"] },
  twitter: { ...TWITTER_BASE, title, description },
};

export default function OnThisDayPage() {
  const index = dayIndex();
  const days = Object.keys(index).sort();
  const months = [...new Set(days.map((d) => Number(d.slice(0, 2))))];
  const total = days.reduce((s, d) => s + index[d].length, 0);
  const ld = collectionLd({
    name: "On this day in tech outages",
    path: "/on-this-day",
    items: days.flatMap((d) => index[d].map((i) => ({ name: i.title, path: `/incidents/${i.slug}` }))),
  });

  return (
    <div className="wrap py-12 sm:py-16">
      <JsonLd data={ld} />
      <header className="page-head">
        <p className="eyebrow">On this day</p>
        <h1>Tech outages, by the day they happened</h1>
        <p className="page-lede">
          {total} incidents across {days.length} dates of the year. Find today, or your birthday.
        </p>
      </header>

      <TodayJump days={days} />

      {months.map((m) => (
        <section key={m} className="otd-month" aria-labelledby={`m-${m}`}>
          <h2 id={`m-${m}`} className="section-title">
            {monthName(m)}
          </h2>
          <ol className="otd-days">
            {days
              .filter((d) => Number(d.slice(0, 2)) === m)
              .map((d) => (
                <li key={d} id={`d-${d}`} className="otd-day">
                  <span className="otd-date tnum">
                    {monthName(m).slice(0, 3)} {Number(d.slice(3))}
                  </span>
                  <ul>
                    {index[d].map((i) => (
                      <li key={i.slug}>
                        <Link href={`/incidents/${i.slug}`} className="otd-item no-underline" data-lfm-nav="otd-page">
                          <span className="otd-meta">
                            <Avatar name={i.company} size={18} />
                            {i.company} · {i.year}
                          </span>
                          <span className="otd-title">{i.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
