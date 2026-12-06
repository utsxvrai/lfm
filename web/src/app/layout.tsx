import type { Metadata } from "next";
import { Source_Serif_4, Inter } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { Analytics } from "@vercel/analytics/next";
import { Amplitude } from "@/components/Amplitude";
import { FEED_ALTERNATES, SITE } from "@/lib/site";

const serif = Source_Serif_4({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-serif",
});

/** UI, headings, titles and diagram labels. The serif is kept for reading. */
const sans = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "Learn From Mistakes — Utsav Rai",
    template: "%s — Learn From Mistakes",
  },
  description:
    "The biggest production failures of the last twenty years, explained from their postmortems: what broke, what engineers believed, what was actually happening, and the lesson.",
  openGraph: {
    type: "website",
    siteName: "Learn From Mistakes",
    url: SITE,
  },
  twitter: { card: "summary_large_image", creator: "@utsxvrai" },
  alternates: FEED_ALTERNATES,
};

/**
 * Applies the stored theme before first paint so a dark-mode reload doesn't
 * flash white. Runs ahead of hydration, hence the raw script.
 */
const THEME_BOOT = `try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${serif.variable} ${sans.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="shell">
          {children}
        </main>
        {/* Traffic (free on Hobby, ~1KB). Amplitude adds behaviour on top and
            only loads when NEXT_PUBLIC_AMPLITUDE_API_KEY is set. */}
        <Analytics />
        <Amplitude />
      </body>
    </html>
  );
}
