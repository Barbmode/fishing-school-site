import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { content, type Subject } from "@/content";
import { levelsHref } from "@/navigation";

/**
 * On a class page, the level the class counts toward, or its placeholder
 * while that is undecided, then a link to how levels work.
 */
export function CountsToward({ level }: { level: Subject["level"] }) {
  const { link } = content.levels();

  return (
    <p className="mt-stack">
      Counts toward{" "}
      <span className="font-bold">
        {"placeholder" in level ? (
          <ContentText value={level.placeholder} />
        ) : (
          <>
            Level {level.number}: <ContentText value={level.name} />
          </>
        )}
      </span>
      .{" "}
      <Link href={levelsHref} className={textLink}>
        <ContentText value={link} />
      </Link>
    </p>
  );
}
