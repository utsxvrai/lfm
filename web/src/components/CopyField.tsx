"use client";

import { useState } from "react";

/** A read-only URL with a copy button beside it. */
export function CopyField({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked — the field is selectable anyway */
    }
  }

  return (
    <div className="copy-field">
      <input aria-label={label} readOnly value={value} onFocus={(e) => e.currentTarget.select()} className="mono" />
      <button type="button" className="btn btn-solid" onClick={copy} data-lfm-nav="copy-feed">
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
