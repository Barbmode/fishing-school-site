import type { Metadata } from "next";

import { ContentText } from "@/components/content-text";
import { LevelSteps } from "@/components/level-steps";
import { content } from "@/content";
import { levelsHref } from "@/navigation";
import { pageMetadata } from "@/page-metadata";

export function generateMetadata(): Metadata {
  const { title, intro } = content.levelsPage();
  return pageMetadata({ title, description: intro, href: levelsHref });
}

/** The levels page: each level, what a student can do after it, and the classes that count toward it, and how it is earned. */
export default function LevelsPage() {
  const { title, intro, classesLabel, howToEarnLabel } = content.levelsPage();

  return (
    <div className="mx-auto flex max-w-page flex-col gap-section px-gutter py-section">
      <div className="flex max-w-measure flex-col gap-stack">
        <h1 className="text-display font-bold desktop:text-display-wide">
          <ContentText value={title} />
        </h1>
        <p className="text-lead">
          <ContentText value={intro} />
        </p>
      </div>
      <LevelSteps
        levels={content.levels()}
        headingLevel={2}
        classesLabel={classesLabel}
        howToEarnLabel={howToEarnLabel}
      />
    </div>
  );
}
