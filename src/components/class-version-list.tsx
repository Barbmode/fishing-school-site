import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { outlineButton } from "@/components/link-styles";
import type { ClassPage, ClassVersion } from "@/content";

type ClassVersionListProps = {
  versions: readonly ClassVersion[];
  /** What each group's class version is called, and who it is for. */
  words: ClassPage["pickYourClass"]["versions"];
  /** The ages the kids' camps take, shown on the kids' camp. */
  kidsAgeRange: string;
};

/**
 * "Pick your class": one block for each way to take a subject's class, with
 * who it is for, how long it runs, its starting price when it has one, and a
 * button to its dates on the sign-up platform. The sign-up URL comes from
 * content as it is; the site never builds one.
 */
export function ClassVersionList({
  versions,
  words,
  kidsAgeRange,
}: ClassVersionListProps) {
  return (
    <ul className="grid gap-stack">
      {versions.map(({ audience, length, startingPrice, signUpUrl }) => {
        const { name, whoFor } = words[audience];
        return (
          <li
            key={audience}
            className="flex flex-col items-start gap-snug rounded-panel border border-rule p-gutter"
          >
            <h3 className="text-lead font-bold">
              <ContentText value={name} />
            </h3>
            <p>
              <ContentText value={whoFor} />
            </p>
            {audience === "kids" && (
              <p className="font-bold">
                Ages <ContentText value={kidsAgeRange} />
              </p>
            )}
            <p>
              <ContentText value={length} />
            </p>
            {startingPrice && (
              <p className="font-bold">
                From <ContentText value={startingPrice.display} />
              </p>
            )}
            <ContentLink value={signUpUrl} className={`mt-snug ${outlineButton}`}>
              See dates
              {/* Every block has this button, so its name says which class. */}
              <span className="sr-only">
                {" for "}
                <ContentText value={name} />
              </span>
            </ContentLink>
          </li>
        );
      })}
    </ul>
  );
}
