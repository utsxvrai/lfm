/**
 * Components report events through this instead of importing an analytics
 * SDK: it only dispatches a DOM event, and `Amplitude.tsx` forwards it when
 * analytics is on. With analytics off, nobody listens and it costs nothing.
 */
export type TrackProps = Record<string, string | number | boolean | null>;

export type TrackDetail = { name: string; props: TrackProps };

export const TRACK_EVENT = "lfm:track";

export function track(name: string, props: TrackProps = {}): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<TrackDetail>(TRACK_EVENT, { detail: { name, props } }));
}
