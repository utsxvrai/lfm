import { allIncidents } from "@/lib/content";

export const dynamic = "force-dynamic";

/** "Surprise me": a fresh random incident on every hit. */
export function GET(request: Request): Response {
  const list = allIncidents();
  const pick = list[Math.floor(Math.random() * list.length)];
  return new Response(null, {
    status: 307,
    headers: {
      Location: new URL(`/incidents/${pick.slug}`, request.url).toString(),
      "Cache-Control": "no-store",
    },
  });
}
