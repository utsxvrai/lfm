import Link from "next/link";
import type { Incident } from "@/lib/content";
import { Avatar } from "@/components/Avatar";
import { prettyDate } from "@/components/ArchiveRow";

/** The shared "incident → its lesson" list used by every collection page. */
export function LessonList({ incidents, nav }: { incidents: Incident[]; nav: string }) {
  return (
    <ol className="lesson-list mt-4">
      {incidents.map((i) => (
        <li key={i.slug}>
          <Link href={`/incidents/${i.slug}`} className="lesson no-underline" data-lfm-nav={nav} data-lfm-post={i.slug}>
            <span className="lesson-meta">
              <Avatar name={i.company} size={20} />
              <span className="co">{i.company}</span>
              <span aria-hidden="true">·</span>
              <span className="tnum">{prettyDate(i.date)}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{i.kind.replace(/-/g, " ")}</span>
            </span>
            <span className="lesson-title">{i.belief ?? i.title}</span>
            {i.rule && (
              <span className="lesson-rule">
                <span className="lesson-k">Lesson</span>
                {i.rule}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ol>
  );
}
