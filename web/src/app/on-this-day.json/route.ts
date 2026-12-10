import { dayIndex } from "@/lib/onthisday";

export const dynamic = "force-static";

/** Fetched by the home "On this day" card after load, so it costs the page nothing. */
export function GET() {
  return Response.json(dayIndex());
}
