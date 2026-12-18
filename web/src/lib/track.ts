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

const OPT_OUT_KEY = "lfm-notrack";
/** "bot/" rather than "bot", so phone brands like Cubot aren't caught. */
const BOT_UA = /headless|lighthouse|bot\/|crawler|spider/i;

/**
 * Whether this browser counts in analytics at all. The firewall turns most
 * bots away before they load a page; this catches automated browsers that get
 * through (they set navigator.webdriver or say so in the user agent). Opening
 * any page with ?notrack=1 keeps the site owner's own visits out for good on
 * that browser; ?notrack=0 undoes it.
 */
export function shouldTrack(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const flag = new URLSearchParams(window.location.search).get("notrack");
    if (flag === "1") localStorage.setItem(OPT_OUT_KEY, "1");
    if (flag === "0") localStorage.removeItem(OPT_OUT_KEY);
    if (localStorage.getItem(OPT_OUT_KEY) === "1") return false;
  } catch {
    /* storage blocked (private mode): fall through to the bot checks */
  }
  if (navigator.webdriver) return false;
  return !BOT_UA.test(navigator.userAgent);
}
