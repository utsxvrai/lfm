import { allCompanies, companyBySlug } from "@/lib/companies";
import { OG_SIZE, ogCard } from "@/lib/og";

export const alt = "Company incidents on Learn From Mistakes";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return allCompanies().map((c) => ({ slug: c.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = companyBySlug(slug);
  if (!c) return ogCard({ title: "Learn From Mistakes", footer: "learnfrommistakes.in" });
  const n = c.incidents.length;
  return ogCard({
    eyebrow: `${n} ${n === 1 ? "incident" : "incidents"} · ${c.firstYear === c.lastYear ? c.firstYear : `${c.firstYear}–${c.lastYear}`}`,
    title: `${c.name}: what broke, and why`,
    footer: `${c.patterns.slice(0, 3).map((p) => p.name).join(" · ")} · learnfrommistakes.in`,
  });
}
