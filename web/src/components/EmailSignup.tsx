"use client";

import { useState, type FormEvent } from "react";
import { track } from "@/lib/track";

/**
 * Signups go to FormSubmit, which emails each one to the site owner. No
 * backend, no database: the list lives in that inbox until there are enough
 * readers to justify a real newsletter tool.
 */
const ENDPOINT = "https://formsubmit.co/ajax/utsavrai2115@gmail.com";

type State = "idle" | "sending" | "done" | "error";

export function EmailSignup({ source, compact = false }: { source: string; compact?: boolean }) {
  const [state, setState] = useState<State>("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    // Bots fill every field; people never see this one.
    if (form.get("website")) return;
    setState("sending");
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          source,
          _subject: "New Learn From Mistakes subscriber",
          _template: "table",
          _captcha: "false",
        }),
      });
      setState(res.ok ? "done" : "error");
      track("signup_submitted", { source, ok: res.ok });
    } catch {
      setState("error");
      track("signup_submitted", { source, ok: false });
    }
  }

  return (
    <section className={`signup${compact ? " compact" : ""}`} aria-labelledby={`signup-${source}`}>
      <p id={`signup-${source}`} className="signup-title">
        One outage a week, in your inbox
      </p>
      {!compact && (
        <p className="signup-text">
          A new incident, what the engineers believed, and the lesson. No spam, unsubscribe any time.
        </p>
      )}

      {state === "done" ? (
        <p className="signup-done" role="status">
          You&apos;re in. The next one lands in your inbox.
        </p>
      ) : (
        <form className="signup-form" onSubmit={onSubmit}>
          <label className="sr-only" htmlFor={`signup-email-${source}`}>
            Email address
          </label>
          <input
            id={`signup-email-${source}`}
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@company.com"
            className="signup-input"
          />
          <input name="website" tabIndex={-1} autoComplete="off" className="signup-hp" aria-hidden="true" />
          <button type="submit" className="btn btn-solid signup-btn" disabled={state === "sending"}>
            {state === "sending" ? "Subscribing…" : "Subscribe"}
          </button>
        </form>
      )}
      {state === "error" && (
        <p className="signup-error" role="alert">
          That didn&apos;t go through. Try again, or use RSS below.
        </p>
      )}
    </section>
  );
}
