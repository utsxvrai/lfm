import type { Metadata } from "next";
import Link from "next/link";
import { allCompanies } from "@/lib/companies";
import { Avatar } from "@/components/Avatar";
import { OG_BASE, TWITTER_BASE, withFeed } from "@/lib/site";

export const metadata: Metadata = {
  title: "Companies",
  description: "Outages and incidents grouped by company: Google, Microsoft, Cloudflare, Amazon, GitHub and more, each from the official postmortem.",
  alternates: withFeed("/companies"),
  openGraph: { ...OG_BASE, url: "/companies", title: "Companies — Learn From Mistakes", images: ["/opengraph-image"] },
  twitter: TWITTER_BASE,
};

export default function CompaniesPage() {
  const companies = allCompanies();
  return (
    <div className="page-wide py-12 sm:py-14">
      <header className="page-head">
        <p className="eyebrow">Companies</p>
        <h1>Who broke what</h1>
        <p className="page-lede">
          {companies.length} companies, from the hyperscalers to the banks. Pick one to see every incident and the
          patterns it keeps running into.
        </p>
      </header>

      <ul className="company-grid mt-10">
        {companies.map((c) => (
          <li key={c.slug}>
            <Link href={`/companies/${c.slug}`} className="company-card no-underline" data-lfm-nav="company-card">
              <Avatar name={c.name} size={28} />
              <span className="min-w-0">
                <span className="company-name">{c.name}</span>
                <span className="company-sub tnum">
                  {c.firstYear === c.lastYear ? c.firstYear : `${c.firstYear}–${c.lastYear}`}
                  {c.patterns[0] && <> · {c.patterns[0].name}</>}
                </span>
              </span>
              <span className="company-n tnum">{c.incidents.length}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
