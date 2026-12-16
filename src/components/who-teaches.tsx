import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { InstructorRows } from "@/components/instructor-list";
import { textLink } from "@/components/link-styles";
import { content, forHowMany, type Instructor } from "@/content";
import { aboutHref } from "@/navigation";

/**
 * A class page's "Who teaches this class": a row for each instructor its
 * file names, then a link to About us worded for one instructor or several.
 */
export function WhoTeaches({
  instructors,
}: {
  instructors: readonly Instructor[];
}) {
  const { heading, aboutLink } = content.classPage().whoTeaches;

  return (
    <section aria-labelledby="who-teaches" className="mt-section">
      <h2 id="who-teaches" className="mb-stack text-heading font-heavy">
        <ContentText value={heading} />
      </h2>
      <InstructorRows instructors={instructors} />
      <p className="mt-stack">
        <Link href={aboutHref} className={textLink}>
          <ContentText value={forHowMany(aboutLink, instructors.length)} />
        </Link>
      </p>
    </section>
  );
}
