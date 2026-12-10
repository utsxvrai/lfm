/**
 * The incident at a glance: key moments in order, first one marked as the
 * trigger and the last as recovery. Every entry comes from the post's own
 * sourced text, in the time zone the source used.
 */
export function IncidentTimeline({
  items,
  tz,
  postmortem,
}: {
  items: Array<{ t: string; e: string }>;
  tz: string | null;
  postmortem: string;
}) {
  if (items.length < 2) return null;
  const last = items.length - 1;
  return (
    <section className="itl" aria-labelledby="itl-title">
      <div className="itl-head">
        <h2 id="itl-title" className="itl-title">
          Timeline
        </h2>
        <span className="itl-tz">
          {tz} ·{" "}
          <a href={postmortem} target="_blank" rel="noreferrer">
            source
          </a>
        </span>
      </div>
      <ol className="itl-list">
        {items.map((x, n) => (
          <li key={`${x.t}-${n}`} className={n === 0 ? "start" : n === last ? "end" : undefined}>
            <span className="itl-dot" aria-hidden="true" />
            <span className="itl-t tnum">{x.t}</span>
            <span className="itl-e">{x.e}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
