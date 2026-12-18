"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { shouldTrack } from "@/lib/track";

/** Vercel's traffic counts, minus automated browsers and the owner's own visits. */
export function VercelAnalytics() {
  return <Analytics beforeSend={(event: BeforeSendEvent) => (shouldTrack() ? event : null)} />;
}
