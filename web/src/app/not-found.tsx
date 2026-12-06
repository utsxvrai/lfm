import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap py-20 sm:py-28">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-[2.2rem] font-semibold leading-tight" style={{ fontFamily: "var(--serif)" }}>This page had an outage.</h1>
      <p className="page-lede">
        Nothing lives at this address. Unlike most of the incidents here, there&apos;s no postmortem for it.
      </p>
      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/" className="btn btn-solid no-underline">
          All stories
        </Link>
        <Link href="/patterns" className="btn no-underline">
          Patterns
        </Link>
        <a href="/random" className="btn no-underline">
          Random incident
        </a>
      </div>
    </div>
  );
}
