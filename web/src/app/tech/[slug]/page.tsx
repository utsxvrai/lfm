import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allTech, techBySlug } from "@/lib/collections";
import { LessonList } from "@/components/LessonList";
import { OG_BASE, TWITTER_BASE, clip, withFeed } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { collectionLd, incidentLink } from "@/lib/ld";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return allTech().map((t) => ({ slug: t.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = techBySlug(slug);
  if (!t) return {};
  const companies = [...new Set(t.incidents.map((i) => i.company))];
  // Search Console shows these pages found via "<tech> issue(s)" and "<tech>
  // outage" searches, so the title uses both words.
  const title = `${t.name} outages and issues: ${t.incidents.length} real incidents explained`;
  const at = companies.length > 4 ? `${companies.slice(0, 4).join(", ")} and more` : companies.join(", ");
  const description = `Real ${t.name} outages and issues at ${at}: what broke, why, and the lesson, from each official postmortem.`;
  return {
    title,
    description: clip(description),
    alternates: withFeed(`/tech/${t.slug}`),
    openGraph: { ...OG_BASE, title, description, url: `/tech/${t.slug}`, images: ["/opengraph-image"] },
    twitter: { ...TWITTER_BASE, title, description },
  };
}

export default async function TechPage({ params }: Props) {
  const { slug } = await params;
  const t = techBySlug(slug);
  if (!t) notFound();
  const companies = [...new Set(t.incidents.map((i) => i.company))];
  const ld = collectionLd({ name: `${t.name} outages and incidents`, path: `/tech/${t.slug}`, crumbs: [{ name: "Technology", path: "/tech" }], items: t.incidents.map(incidentLink) });

  return (
    <div className="page-wide py-12 sm:py-14">
      <JsonLd data={ld} />
      <Link href="/tech" className="text-[0.85rem] dimmer no-underline hover:underline">
        ← All technologies
      </Link>
      <header className="page-head mt-6">
        <p className="eyebrow">Technology</p>
        <h1>{t.name} outages and incidents</h1>
        <p className="page-lede">
          {t.incidents.length} production incidents involving {t.name}, at {companies.length}{" "}
          {companies.length === 1 ? "company" : "companies"}. Each is rebuilt from the official postmortem.
        </p>
      </header>
      <section className="mt-10" aria-labelledby="list-title">
        <h2 id="list-title" className="section-title">
          What went wrong, and what it teaches
        </h2>
        <LessonList incidents={t.incidents} nav="tech-list" />
      </section>
    </div>
  );
}
