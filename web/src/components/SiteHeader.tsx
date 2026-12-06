import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LogoMark, Wordmark } from "@/components/Logo";
import { SiteNav } from "@/components/SiteNav";
import { MobileMenu } from "@/components/MobileMenu";

/** Sticky publication bar: mark and sections on the left, actions right. */
export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand no-underline" aria-label="Learn From Mistakes — home" data-lfm-nav="home">
          <LogoMark size={30} />
          <Wordmark />
        </Link>

        <SiteNav />

        <div className="site-actions">
          <Link href="/subscribe" className="icon-btn rss-btn" aria-label="Subscribe via RSS" title="Subscribe via RSS" data-lfm-nav="nav-rss">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M5 11a8 8 0 0 1 8 8M5 5a14 14 0 0 1 14 14" />
              <circle cx="6" cy="18" r="1.4" fill="currentColor" stroke="none" />
            </svg>
          </Link>
          <ThemeToggle />
          <a
            href="https://x.com/utsxvrai"
            target="_blank"
            rel="noreferrer"
            className="btn btn-solid no-underline follow-btn"
          >
            Follow
          </a>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
