import type { Metadata } from "next";

import { ContentText } from "@/components/content-text";
import { InstructorCards } from "@/components/instructor-list";
import { ProofLines } from "@/components/proof-lines";
import { content, forHowMany } from "@/content";
import { aboutHref } from "@/navigation";
import { pageMetadata } from "@/page-metadata";

export function generateMetadata(): Metadata {
  const { title, story } = content.aboutPage();
  // The story's first paragraph.
  return pageMetadata({ title, description: story[0], href: aboutHref });
}

/**
 * About us: the school's story and the proof lines under it, every
 * instructor and the safety summary.
 */
export default function AboutPage() {
  const {
    title,
    story,
    instructors: instructorWords,
    safety,
  } = content.aboutPage();
  const instructors = content.instructors();

  return (
    <div className="mx-auto flex max-w-page flex-col gap-section px-gutter py-section">
      <div className="flex max-w-measure flex-col gap-stack">
        <h1 className="text-display font-bold desktop:text-display-wide">
          <ContentText value={title} />
        </h1>
        {story.map((paragraph, index) => (
          <p key={index} className={index === 0 ? "text-lead" : undefined}>
            <ContentText value={paragraph} />
          </p>
        ))}
        <ProofLines />
      </div>

      <section aria-labelledby="about-instructors">
        <h2 id="about-instructors" className="mb-stack text-heading font-heavy">
          <ContentText
            value={forHowMany(instructorWords.heading, instructors.length)}
          />
        </h2>
        <InstructorCards instructors={instructors} />
      </section>

      <section aria-labelledby="about-safety" className="max-w-measure">
        <h2 id="about-safety" className="mb-stack text-heading font-heavy">
          <ContentText value={safety.heading} />
        </h2>
        <ul className="flex list-disc flex-col gap-tight pl-gutter">
          {safety.points.map((point, index) => (
            <li key={index}>
              <ContentText value={point} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
