import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { audiences, type HomePage } from "@/content";
import { classesViewHref } from "@/navigation";

type Doors = HomePage["whosLearning"]["doors"];

/**
 * "Just me", "My family" and "My kid": one door for each group, opening the
 * classes list already showing that group's classes.
 */
export function DoorList({ doors }: { doors: Doors }) {
  return (
    <ul className="grid gap-stack desktop:grid-cols-3 desktop:gap-gutter">
      {audiences.map((audience) => {
        const door = doors[audience];
        return (
          <li key={audience}>
            <Link
              href={classesViewHref(audience)}
              className="flex h-full min-h-touch flex-col gap-tight rounded-panel border border-ink p-gutter hover:bg-band-tint"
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
