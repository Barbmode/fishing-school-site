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
          // today, and stretches over the whole card, so tapping the photo
          // works too.
          <li
            key={audience}
            className="relative flex items-start gap-gutter rounded-panel border border-ink p-gutter hover:bg-band-tint desktop:flex-col desktop:items-stretch desktop:gap-stack"
          >
            {/* Keep in step with --container-thumbnail, --breakpoint-desktop and --container-page in globals.css. */}
            <div className="w-thumbnail shrink-0 desktop:w-full">
              <PhotoSlot
                photo={door.photo}
                // A third of the page on desktop, less the card's padding.
                sizes="(min-width: 60rem) 20rem, 6rem"
                small
              />
            </div>
            <Link
              href={classesViewHref(audience)}
              className="flex min-h-touch min-w-0 flex-col gap-tight after:absolute after:inset-flush after:rounded-panel"
            >
              <span className="text-lead font-bold">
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
