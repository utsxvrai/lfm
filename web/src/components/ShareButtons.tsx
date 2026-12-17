"use client";

import { useState } from "react";

import { SITE } from "@/lib/site";
import { track } from "@/lib/track";

/** Copy-link and share-on-X: in the article's left rail, and inline on narrow screens. */
export function ShareButtons({ title, path, className = "" }: { title: string; path: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const url = `${SITE}${path}`;

  async function copy() {
    try {
      // Phones get the native share sheet; desktops copy the link.
      if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
        track("share_clicked", { target: "article", method: "native", from_path: path });
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      track("share_clicked", { target: "article", method: "copy", from_path: path });
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked — nothing useful to do */
    }
  }

  return (
    <div className={className}>
      <p className="rail-section-title">Share</p>
      <div className="share-row">
        <button type="button" className="btn" onClick={copy}>
          {copied ? "Copied ✓" : "Share link"}
        </button>
        <a
          className="btn no-underline"
          target="_blank"
          rel="noreferrer"
          data-lfm-share="article"
          href={`https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`}
        >
          Post on X
        </a>
      </div>
    </div>
  );
}
