import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { PhotoSlot } from "@/components/photo-slot";
import type { Subject } from "@/content";
import { subjectHref } from "@/navigation";

type SubjectTilesProps = {
  subjects: Subject[];
  /** The level of each subject's name, one below the heading the tiles sit under. */
  headingLevel: 2 | 3;
};

/**
 * One tile per subject: its photo, name and one line, linking to its page.
 * Four across on desktop, one under another on a phone.
 */
export function SubjectTiles({ subjects, headingLevel }: SubjectTilesProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <ul className="grid gap-section desktop:grid-cols-4 desktop:gap-gutter">
      {subjects.map(({ slug, name, summary, photo }) => (
        // The link is on the name, so a screen reader hears just the name,
        // and stretches over the whole tile, so tapping the photo works too.
        <li key={slug} className="relative flex flex-col gap-snug">
          <PhotoSlot
            photo={photo}
            // A quarter of the page on desktop, full width on a phone. Keep in
            // step with --breakpoint-desktop and --container-page in globals.css.
            sizes="(min-width: 60rem) 17rem, 100vw"
          />
          <Heading className="text-lead font-bold">
            <Link
              href={subjectHref(slug)}
              className={`${textLink} after:absolute after:inset-flush`}
            >
              <ContentText value={name} />
            </Link>
          </Heading>
          <p>
            <ContentText value={summary} />
          </p>
        </li>
      ))}
    </ul>
  );
}
