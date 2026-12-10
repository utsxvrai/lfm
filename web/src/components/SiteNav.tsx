"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/", label: "Stories", nav: "nav-stories", match: (p: string) => p === "/" || p.startsWith("/incidents/") },
  { href: "/patterns", label: "Patterns", nav: "nav-patterns", match: (p: string) => p.startsWith("/patterns") },
  { href: "/companies", label: "Companies", nav: "nav-companies", match: (p: string) => p.startsWith("/companies") },
  { href: "/timeline", label: "Timeline", nav: "nav-timeline", match: (p: string) => p.startsWith("/timeline") },
  { href: "/on-this-day", label: "On this day", nav: "nav-otd", match: (p: string) => p.startsWith("/on-this-day") },
  { href: "/compare/aws-vs-azure-vs-google-cloud", label: "Compare", nav: "nav-compare", match: (p: string) => p.startsWith("/compare") },
  { href: "/quiz", label: "Quiz", nav: "nav-quiz", match: (p: string) => p.startsWith("/quiz"), isNew: true },
];

/** Section links; marks the one you're in. "Stories" hides on phones — the logo goes home. */
export function SiteNav() {
  const path = usePathname() ?? "/";
  return (
    <nav className="site-nav" aria-label="Sections">
      {ITEMS.map((it) => {
        const here = it.match(path);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`no-underline${it.href === "/" ? " nav-home" : ""}${it.href === "/companies" ? " nav-minor" : ""}`}
            aria-current={here ? "page" : undefined}
            data-lfm-nav={it.nav}
          >
            {it.label}
            {"isNew" in it && it.isNew && <span className="nav-new">New</span>}
          </Link>
        );
      })}
    </nav>
  );
}
