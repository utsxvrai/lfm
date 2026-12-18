import type { Metadata } from "next";
import { Source_Serif_4, Inter } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { VercelAnalytics } from "@/components/VercelAnalytics";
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
    default: "Learn From Mistakes: famous production outages, explained from their postmortems",
    template: "%s — Learn From Mistakes",
  },
  description:
    "200+ famous outages and breaches at AWS, Google, Cloudflare, Microsoft, GitHub and more, explained from their postmortems: what broke, what engineers believed, and the lesson.",
  openGraph: {
    type: "website",
    siteName: "Learn From Mistakes",
    url: SITE,
  },
  twitter: { card: "summary_large_image", creator: "@utsxvrai" },
  alternates: FEED_ALTERNATES,
};

/** Site name, author and the home search box, for search engines. */
const SITE_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      name: "Learn From Mistakes",
      url: SITE,
      publisher: { "@id": `${SITE}/#org` },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${SITE}/?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${SITE}/#org`,
      name: "Learn From Mistakes",
      url: SITE,
      logo: `${SITE}/icon.svg`,
      founder: { "@id": `${SITE}/#author` },
      sameAs: ["https://x.com/utsxvrai"],
    },
    {
      "@type": "Person",
      "@id": `${SITE}/#author`,
      name: "Utsav Rai",
      url: "https://x.com/utsxvrai",
      sameAs: ["https://x.com/utsxvrai", "https://github.com/utsxvrai"],
    },
  ],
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
        <script
          type="application/ld+json"
          // Static site identity; `<` escaped so the JSON can't close the tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_LD).replace(/</g, "\\u003c") }}
        />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="shell">
          {children}
        </main>
        <SiteFooter />
        {/* Traffic (free on Hobby, ~1KB). Amplitude adds behaviour on top and
            only loads when NEXT_PUBLIC_AMPLITUDE_API_KEY is set. Both skip
            automated browsers and ?notrack=1 visits (lib/track). */}
        <VercelAnalytics />
        <Amplitude />
      </body>
    </html>
  );
}
