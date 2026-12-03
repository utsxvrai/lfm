import { allIncidents } from "@/lib/content";
import { OG_SIZE, ogCard } from "@/lib/og";

export const alt = "Timeline of outages and breaches on Learn From Mistakes";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const list = allIncidents();
  const years = list.map((i) => i.year);
  return ogCard({
    eyebrow: `Timeline · ${Math.min(...years)}–${Math.max(...years)}`,
    title: `${list.length} outages and breaches, year by year`,
    footer: "Every dot links to its postmortem · learnfrommistakes.in",
  });
}
