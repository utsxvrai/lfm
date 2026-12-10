import type { Metadata } from "next";
import Link from "next/link";
import { allTech } from "@/lib/collections";
import { OG_BASE, TWITTER_BASE, withFeed } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { collectionLd, incidentLink } from "@/lib/ld";

export const metadata: Metadata = {
  title: "Outages by technology",
  description: "Production incidents grouped by the technology involved: AWS, BGP, DNS, Kubernetes, MySQL, TLS and more, each from its postmortem.",
  alternates: withFeed("/tech"),
  openGraph: { ...OG_BASE, url: "/tech", title: "Outages by technology — Learn From Mistakes", images: ["/opengraph-image"] },
  twitter: TWITTER_BASE,
};

export default function TechIndex() {
  const tech = allTech();
  const ld = collectionLd({ name: "Outages by technology", path: "/tech", items: tech.map((t) => ({ name: `${t.name} outages`, path: `/tech/${t.slug}` })) });
  return (
    <div className="page-wide py-12 sm:py-14">
      <JsonLd data={ld} />
      <header className="page-head">
        <p className="eyebrow">Technology</p>
        <h1>Outages by technology</h1>
        <p className="page-lede">The systems that keep showing up in postmortems. Pick one for every incident that involved it.</p>
      </header>
      <ul className="company-grid mt-10">
        {tech.map((t) => (
          <li key={t.slug}>
            <Link href={`/tech/${t.slug}`} className="company-card no-underline" data-lfm-nav="tech-card">
              <span className="min-w-0">
                <span className="company-name">{t.name}</span>
                <span className="company-sub">{[...new Set(t.incidents.map((i) => i.company))].slice(0, 3).join(", ")}</span>
              </span>
              <span />
              <span className="company-n tnum">{t.incidents.length}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
