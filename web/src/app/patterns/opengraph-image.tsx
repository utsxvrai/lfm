import { allPatterns } from "@/lib/patterns";
import { OG_SIZE, ogCard } from "@/lib/og";

export const alt = "Failure patterns on Learn From Mistakes";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const n = allPatterns().length;
  return ogCard({
    eyebrow: `${n} failure patterns`,
    title: "Different companies, same mistakes",
    footer: "Cascading failures, bad config pushes, BGP, DNS and more · learnfrommistakes.in",
  });
}
