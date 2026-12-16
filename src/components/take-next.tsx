import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import type { SubjectLink } from "@/content";
import { subjectHref } from "@/navigation";

type TakeNextProps = {
  id: string;
  heading: string;
  /** The subject suggested next. */
  subject: SubjectLink;
  className?: string;
};

/**
 * "What to take next" on a class page: the subject suggested next, with its
 * name and one line, linking to its page.
 */
export function TakeNext({ id, heading, subject, className }: TakeNextProps) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={className}>
      <h2 id={`${id}-heading`} className="mb-stack text-heading font-heavy">
        <ContentText value={heading} />
      </h2>
      {/* The link is on the name, so a screen reader hears just the name,
          and stretches over the whole block, so tapping anywhere works. */}
      <div className="relative flex flex-col items-start gap-snug rounded-panel border border-rule p-gutter hover:bg-band-tint">
        <h3 className="text-lead font-bold">
          <Link
            href={subjectHref(subject.slug)}
            className={`${textLink} after:absolute after:inset-flush`}
          >
            <ContentText value={subject.name} />
          </Link>
        </h3>
        <p>
          <ContentText value={subject.summary} />
        </p>
      </div>
    </section>
  );
}
