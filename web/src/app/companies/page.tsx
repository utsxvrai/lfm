import type { Metadata } from "next";
import Link from "next/link";
import { allCompanies } from "@/lib/companies";
import { Avatar } from "@/components/Avatar";
import { OG_BASE, TWITTER_BASE, withFeed } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { collectionLd, incidentLink } from "@/lib/ld";

export const metadata: Metadata = {
  title: "Tech company outages and postmortems, by company",
  description: "Outages and incidents grouped by company: Google, Microsoft, Cloudflare, Amazon, GitHub and more, each from the official postmortem.",
  alternates: withFeed("/companies"),
  openGraph: { ...OG_BASE, url: "/companies", title: "Tech company outages, by company — Learn From Mistakes", images: ["/opengraph-image"] },
  twitter: TWITTER_BASE,
};

export default function CompaniesPage() {
  const companies = allCompanies();
  const ld = collectionLd({ name: "Outages by company", path: "/companies", items: companies.map((c) => ({ name: `${c.name} outages`, path: `/companies/${c.slug}` })) });
  return (
    <div className="page-wide py-12 sm:py-14">
      <JsonLd data={ld} />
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
