import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { LevelSteps } from "@/components/level-steps";
import { textLink } from "@/components/link-styles";
import { content } from "@/content";
import { levelsHref } from "@/navigation";

/**
 * The home page's levels: a short intro, the levels in order as numbered
 * steps, and a link to the levels page, which explains each one.
 */
export function HomeLevels() {
  const { onHome, link, levels } = content.levels();

  return (
    <section
      aria-labelledby="levels"
      className="mx-auto max-w-page px-gutter pt-section"
    >
      <h2 id="levels" className="mb-stack text-heading font-bold">
        <ContentText value={onHome.heading} />
      </h2>
      <p className="mb-stack max-w-measure">
        <ContentText value={onHome.intro} />
      </p>
      <LevelSteps levels={levels} headingLevel={3} />
      <p className="mt-stack">
        <Link href={levelsHref} className={textLink}>
          <ContentText value={link} />
        </Link>
      </p>
    </section>
  );
}
