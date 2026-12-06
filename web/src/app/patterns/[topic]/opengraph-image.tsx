import { allPatterns, patternBySlug } from "@/lib/patterns";
import { OG_SIZE, ogCard } from "@/lib/og";

export const alt = "Failure pattern on Learn From Mistakes";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamicParams = false;

export function generateStaticParams() {
  return allPatterns().map((p) => ({ topic: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const p = patternBySlug(topic);
  if (!p) return ogCard({ title: "Learn From Mistakes", footer: "learnfrommistakes.in" });
  const more = p.companies.length > 4 ? ` +${p.companies.length - 4} more` : "";
  return ogCard({
    eyebrow: `Pattern · ${p.incidents.length} incidents · ${p.firstYear === p.lastYear ? p.firstYear : `${p.firstYear}–${p.lastYear}`}`,
    title: p.name,
    footer: `${p.companies.slice(0, 4).join(", ")}${more} · learnfrommistakes.in`,
  });
}
