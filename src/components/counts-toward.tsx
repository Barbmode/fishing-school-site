import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { content, type Level, type Undecided } from "@/content";
import { levelsHref } from "@/navigation";

/**
 * A class page's line saying which level the class counts toward, such as
 * "Counts toward Level 1: Deckhand", then a link to how levels work. While
 * the level is undecided its placeholder shows in its place.
 */
export function CountsToward({ level }: { level: Level | Undecided }) {
  const { countsToward, link } = content.levelsPage().classPage;

  return (
    <p className="max-w-measure">
      <ContentText value={countsToward} />{" "}
      <strong>
        {"placeholder" in level ? (
          <ContentText value={level.placeholder} />
        ) : (
          <>
            Level {level.number}: <ContentText value={level.name} />
          </>
        )}
      </strong>
      .{" "}
      <Link href={levelsHref} className={textLink}>
        <ContentText value={link} />
      </Link>
    </p>
  );
}
