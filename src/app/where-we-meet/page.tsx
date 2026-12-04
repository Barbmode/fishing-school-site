import type { Metadata } from "next";

import { ContentText } from "@/components/content-text";
import { PlaceList } from "@/components/place-list";
import { content } from "@/content";
import { whereWeMeetHref } from "@/navigation";
import { pageMetadata } from "@/page-metadata";

export function generateMetadata(): Metadata {
  const { title, intro } = content.locationsPage();
  return pageMetadata({ title, description: intro, href: whereWeMeetHref });
}

/** Where we meet: each place classes meet, with its address, parking and a link that opens the maps app. */
export default function WhereWeMeetPage() {
  const { title, intro, ...words } = content.locationsPage();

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
      <PlaceList locations={content.locations()} words={words} />
    </div>
  );
}
