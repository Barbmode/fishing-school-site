import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { LevelSteps } from "@/components/level-steps";
import { textLink } from "@/components/link-styles";
import { content } from "@/content";
import { levelsHref } from "@/navigation";

/**
 * The home page's Levels: a short intro, the levels' marks in order joined
 * by a line, each with the level's name and what a student can do after it,
 * and a link to the levels page. The levels page shows the same marks.
 */
export function LevelsSection() {
  const { heading, intro, link } = content.levelsPage().home;

  return (
    <section aria-labelledby="levels" className="bg-ink text-ground">
      <div className="mx-auto max-w-page px-gutter py-section desktop:py-section-wide">
        <h2 id="levels" className="text-heading font-heavy">
          <ContentText value={heading} />
        </h2>
        <p className="mt-snug mb-section max-w-measure text-on-ink-soft">
          <ContentText value={intro} />
        </p>
        <LevelSteps levels={content.levels()} headingLevel={3} />
        <p className="mt-stack">
          <Link href={levelsHref} className={textLink}>
            <ContentText value={link} />
          </Link>
        </p>
      </div>
    </section>
  );
}
