import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { PhotoSlot } from "@/components/photo-slot";
import { audiences, type HomePage } from "@/content";
import { classesViewHref } from "@/navigation";

type Doors = HomePage["whosLearning"]["doors"];

/**
 * "Just me", "My family" and "My kid": one door for each group, opening the
 * classes list already showing that group's classes. On desktop, three cards
 * side by side, each its photo above its name and line; on a phone, three
 * rows, each a small photo beside them.
 */
export function DoorList({ doors }: { doors: Doors }) {
  return (
    <ul className="grid gap-stack desktop:grid-cols-3 desktop:gap-gutter">
      {audiences.map((audience) => {
        const door = doors[audience];
        return (
          // The link holds the door's words, so a screen reader hears them as
          // its name, and stretches over the whole card, so tapping the photo
          // works too.
          <li
            key={audience}
            className="group relative flex items-center gap-gutter border-b border-rule py-stack first:border-t desktop:flex-col desktop:items-stretch desktop:gap-stack desktop:border-y-0 desktop:py-flush desktop:first:border-t-0"
          >
            {/* Keep in step with --container-thumbnail, --breakpoint-desktop, --container-page and --spacing-gutter in globals.css. */}
            <div className="w-thumbnail shrink-0 desktop:w-full">
              <PhotoSlot
                photo={door.photo}
                // On desktop, a third of the page, less the gaps between the
                // cards and each card's padding: 20rem once the page is at its
                // widest. On a phone, a thumbnail.
                sizes="(min-width: 72rem) 22.5rem, (min-width: 60rem) calc((100vw - 5rem) / 3), 6rem"
                small="on a phone"
              />
            </div>
            <Link
              href={classesViewHref(audience)}
              className="flex min-h-touch min-w-flush flex-col gap-tight after:absolute after:inset-flush after:rounded-panel"
            >
              <span className="font-display text-lead font-heavy decoration-bay decoration-4 underline-offset-6 group-hover:underline desktop:text-heading">
                <ContentText value={door.title} />
              </span>
              <span>
                <ContentText value={door.description} />
              </span>
              {"ageRange" in door && (
                <span className="font-bold">
                  Ages <ContentText value={door.ageRange} />
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
