import type { Metadata } from "next";
import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { LevelSteps } from "@/components/level-steps";
import { textLink } from "@/components/link-styles";
import { content } from "@/content";
import { subjectHref } from "@/navigation";

export function generateMetadata(): Metadata {
  return { title: content.levels().title };
}

/**
 * How levels work: each level in order, with what a student can do after it
 * and the classes that count toward it.
 */
export default function LevelsPage() {
  const { title, intro, classesHeading, levels } = content.levels();

  return (
    <div className="mx-auto max-w-page px-gutter py-section">
      <h1 className="text-display font-bold desktop:text-display-wide">
        <ContentText value={title} />
      </h1>
      <p className="mt-stack mb-section max-w-measure text-lead">
        <ContentText value={intro} />
      </p>

      <LevelSteps levels={levels} headingLevel={2}>
        {({ number, canDo }) => {
          const classes = content.classesToward(number);
          return (
            <>
              <p>
                <ContentText value={canDo} />
              </p>
              {/* A level no class counts toward yet has no list. */}
              {classes.length > 0 && (
                <>
                  <h3 className="mt-snug font-bold">
                    <ContentText value={classesHeading} />
                  </h3>
                  <ul>
                    {classes.map(({ slug, name }) => (
                      <li key={slug}>
                        <Link href={subjectHref(slug)} className={textLink}>
                          <ContentText value={name} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          );
        }}
      </LevelSteps>
    </div>
  );
}
