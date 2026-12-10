import Link from "next/link";
import { allTech, allYears } from "@/lib/collections";
import { allIncidents } from "@/lib/content";

/** Every collection page, linked from every page: readers find more, crawlers find everything. */
export function SiteFooter() {
  const years = allYears().slice(0, 6);
  const tech = allTech().slice(0, 6);
  const n = allIncidents().length;

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <h2>Learn From Mistakes</h2>
          <p className="footer-about">
            {n} famous production outages and breaches, each rebuilt from the company&apos;s own postmortem, with every
            claim linked to its source. Written by{" "}
            <a href="https://x.com/utsxvrai" target="_blank" rel="noreferrer">
              Utsav Rai
            </a>
            .
          </p>
        </div>
        <nav aria-label="Explore">
          <h2>Explore</h2>
          <ul>
            <li><Link href="/">Stories</Link></li>
            <li><Link href="/patterns">Patterns</Link></li>
            <li><Link href="/companies">Companies</Link></li>
            <li><Link href="/lessons">All lessons</Link></li>
            <li><Link href="/timeline">Timeline</Link></li>
            <li><Link href="/on-this-day">On this day</Link></li>
            <li><Link href="/quiz">Quiz: guess the root cause</Link></li>
            <li><Link href="/compare/aws-vs-azure-vs-google-cloud">AWS vs Azure vs Google</Link></li>
            <li><a href="/random">Random incident</a></li>
            <li><Link href="/subscribe">Subscribe</Link></li>
          </ul>
        </nav>
        <nav aria-label="By year">
          <h2>By year</h2>
          <ul>
            {years.map((y) => (
              <li key={y.year}>
                <Link href={`/years/${y.year}`}>Outages of {y.year}</Link>
              </li>
            ))}
            <li><Link href="/years">All years →</Link></li>
          </ul>
        </nav>
        <nav aria-label="By technology">
          <h2>By technology</h2>
          <ul>
            {tech.map((t) => (
              <li key={t.slug}>
                <Link href={`/tech/${t.slug}`}>{t.name} outages</Link>
              </li>
            ))}
            <li><Link href="/tech">All technologies →</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
