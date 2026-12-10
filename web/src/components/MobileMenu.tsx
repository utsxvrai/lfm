"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const LINKS = [
  { href: "/", label: "Stories", match: (p: string) => p === "/" || p.startsWith("/incidents/") },
  { href: "/patterns", label: "Patterns", match: (p: string) => p.startsWith("/patterns") },
  { href: "/companies", label: "Companies", match: (p: string) => p.startsWith("/companies") },
  { href: "/timeline", label: "Timeline", match: (p: string) => p.startsWith("/timeline") },
  { href: "/on-this-day", label: "On this day", match: (p: string) => p.startsWith("/on-this-day") },
  { href: "/compare/aws-vs-azure-vs-google-cloud", label: "Compare: AWS vs Azure vs Google", match: (p: string) => p.startsWith("/compare") },
  { href: "/quiz", label: "Quiz: guess the root cause", match: (p: string) => p.startsWith("/quiz") },
  { href: "/subscribe", label: "Subscribe", match: (p: string) => p.startsWith("/subscribe") },
];

/** Phone-width navigation: one button, a panel with every section. */
export function MobileMenu() {
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on navigation, Escape, or a tap outside.
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div className="mobile-menu" ref={ref}>
      <button
        type="button"
        className="icon-btn"
        aria-expanded={open}
        aria-controls="mobile-menu-panel"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
        data-lfm-nav="mobile-menu"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <nav id="mobile-menu-panel" className="mobile-menu-panel" aria-label="Site">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="no-underline" aria-current={l.match(path) ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
          <a href="/random" className="no-underline">
            Random incident
          </a>
          <a href="https://x.com/utsxvrai" target="_blank" rel="noreferrer" className="btn btn-solid no-underline mobile-menu-x">
            Follow on X
          </a>
        </nav>
      )}
    </div>
  );
}
