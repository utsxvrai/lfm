import { allIncidents } from "@/lib/content";

export const dynamic = "force-static";

/**
 * Text the home search matches on but never renders (belief, rule, impact,
 * stack), keyed by slug. Fetched only once someone types a query, so it stays
 * out of the home page's HTML.
 */
export function GET() {
  const index = Object.fromEntries(
    allIncidents().map((i) => [i.slug, `${i.belief ?? ""} ${i.rule ?? ""} ${i.impact ?? ""} ${i.stack.join(" ")}`]),
  );
  return Response.json(index);
}
