import type { Metadata } from "next";

import { ContentText } from "@/components/content-text";
import { CredentialList } from "@/components/credential-list";
import { InstructorCards } from "@/components/instructor-list";
import { content, forHowMany } from "@/content";

export function generateMetadata(): Metadata {
  return { title: content.aboutPage().title };
}

/**
 * About us: the school's story, every instructor, the credentials there are
 * to show and the safety summary. With no credentials to show, as on the
 * live site before any is confirmed, that section is left out.
 */
export default function AboutPage() {
  const {
    title,
    story,
    instructors: instructorWords,
    safety,
  } = content.aboutPage();
  const instructors = content.instructors();
  const credentials = content.credentials();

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
      </div>

      <section aria-labelledby="about-instructors">
        <h2 id="about-instructors" className="mb-stack text-heading font-bold">
          <ContentText
            value={forHowMany(instructorWords.heading, instructors.length)}
          />
        </h2>
        <InstructorCards instructors={instructors} />
      </section>

      {credentials.credentials.length > 0 && (
        <section aria-labelledby="about-credentials">
          <h2
            id="about-credentials"
            className="mb-stack text-heading font-bold"
          >
            <ContentText value={credentials.heading} />
          </h2>
          <CredentialList credentials={credentials} />
        </section>
      )}

      <section aria-labelledby="about-safety" className="max-w-measure">
        <h2 id="about-safety" className="mb-stack text-heading font-bold">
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
