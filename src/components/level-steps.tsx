import type { ReactNode } from "react";

import { ContentText } from "@/components/content-text";
import type { Level } from "@/content";

type LevelStepsProps = {
  levels: readonly Level[];
  /** The level of each level's heading, one below the heading the steps sit under. */
  headingLevel: 2 | 3;
  /** More about a level, under its number and name, such as what a student can do after it. */
  children?: (level: Level) => ReactNode;
};

/**
 * The levels as numbered steps, in order, each with its number and name.
 * Side by side in one row on desktop, one under another on a phone.
 */
export function LevelSteps({ levels, headingLevel, children }: LevelStepsProps) {
  const Heading = `h${headingLevel}` as const;

  return (
    <ol className="grid gap-stack desktop:auto-cols-fr desktop:grid-flow-col desktop:gap-gutter">
      {levels.map((level) => (
        <li
          key={level.number}
          className="flex flex-col items-start gap-snug rounded-panel border border-rule p-gutter"
        >
          <Heading className="text-lead font-bold">
            <span className="block text-label">Level {level.number}</span>{" "}
            <ContentText value={level.name} />
          </Heading>
          {children?.(level)}
        </li>
      ))}
    </ol>
  );
}
