import Image from "next/image";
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
  /**
   * The words before how each level is earned, to show it, as the levels
   * page does. Left out, how a level is earned is not shown.
   */
  howToEarnLabel?: string;
};

/**
 * The levels' marks in order, joined by a line: each level's mark picture,
 * or its number in a circle until it has one, with its name and what a
 * student can do after it. On desktop the marks sit in a row, each level's
 * words under its mark; on a phone they run down the side, each level's
 * words beside it. On the levels page, each also lists the classes that
 * count toward it and how it is earned.
 */
export function LevelSteps({
  levels,
  headingLevel,
  classesLabel,
  howToEarnLabel,
}: LevelStepsProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    // No gap between the levels, so the line from one mark meets the next.
    <ol className="flex flex-col desktop:grid desktop:auto-cols-fr desktop:grid-flow-col">
      {levels.map(
        (
          { number, name, canDoAfter, howToEarn, mark, classes = [] },
          index,
        ) => (
          <li
            key={number}
            id={levelId(number)}
            className="flex scroll-mt-stack gap-gutter desktop:flex-col desktop:gap-stack"
          >
            {/* Only seen: the name says which level it is. */}
            <div
              aria-hidden="true"
              className="flex shrink-0 flex-col items-center desktop:flex-row"
            >
              <Mark number={number} mark={mark} />
              {index < levels.length - 1 && (
                // The line to the next level's mark: down the side on a phone,
                // across on desktop.
                <div className="flex-1 border-l-2 border-bay desktop:border-t-2 desktop:border-l-0" />
              )}
            </div>
            <div className="flex min-w-flush flex-col items-start gap-snug pb-section desktop:pr-gutter desktop:pb-flush">
              <Heading className="text-lead font-bold">
                {/* The mark is only seen, so the name says the number too. */}
                <span className="sr-only">Level {number}: </span>
                <ContentText value={name} />
              </Heading>
              <p>
                <ContentText value={canDoAfter} />
              </p>
              {howToEarnLabel && (
                <p>
                  <strong>
                    <ContentText value={howToEarnLabel} />:
                  </strong>{" "}
                  <ContentText value={howToEarn} />
                </p>
              )}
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
            </div>
          </li>
        ),
      )}
    </ol>
  );
}

/** A level's mark: its picture, or its number in a circle until it has one. */
function Mark({ number, mark }: Pick<Level, "number" | "mark">) {
  return mark ? (
    <div className="relative size-mark shrink-0">
      {/* Keep in step with --spacing-mark in globals.css. */}
      <Image src={mark} alt="" fill sizes="4rem" className="object-contain" />
    </div>
  ) : (
    <div className="flex size-mark shrink-0 items-center justify-center rounded-round bg-bay font-display text-heading font-heavy text-action-ink">
      {number}
    </div>
  );
}
