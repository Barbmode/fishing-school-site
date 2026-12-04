import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import type { ClassTowardLevel, Level } from "@/content";
import { levelId, subjectHref } from "@/navigation";

type LevelStepsProps = {
  levels: readonly (Level & { classes?: readonly ClassTowardLevel[] })[];
  /** The level of each level's name, one below the heading the steps sit under. */
  headingLevel: 2 | 3;
  /**
   * The words above each level's classes, to list the classes that count
   * toward it, as the levels page does. Left out, no classes are listed.
   */
  classesLabel?: string;
};

/**
 * The levels as numbered steps, in order: each level's number in a circle,
 * its name and what a student can do after it. On the levels page, each also
 * lists the classes that count toward it.
 */
export function LevelSteps({
  levels,
  headingLevel,
  classesLabel,
}: LevelStepsProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <ol className="grid gap-section desktop:auto-cols-fr desktop:grid-flow-col desktop:gap-gutter">
      {levels.map(({ number, name, canDoAfter, classes = [] }) => (
        <li
          key={number}
          id={levelId(number)}
          className="flex scroll-mt-stack flex-col items-start gap-snug border-t border-rule pt-gutter"
        >
          <span
            aria-hidden="true"
            className="flex size-touch items-center justify-center rounded-round border border-ink text-lead font-bold"
          >
            {number}
          </span>
          <Heading className="text-lead font-bold">
            {/* The number in the circle is only seen, so the name says it too. */}
            <span className="sr-only">Level {number}: </span>
            <ContentText value={name} />
          </Heading>
          <p>
            <ContentText value={canDoAfter} />
          </p>
          {classesLabel && classes.length > 0 && (
            <div className="mt-snug">
              <p className="font-bold">
                <ContentText value={classesLabel} />
              </p>
              <ul>
                {classes.map(({ slug, name: className }) => (
                  <li key={slug}>
                    <Link href={subjectHref(slug)} className={textLink}>
                      <ContentText value={className} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
