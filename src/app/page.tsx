import type { Metadata } from "next";

import { ClosingSection } from "@/components/closing-section";
import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { DoorList } from "@/components/door-list";
import { LevelsSection } from "@/components/levels-section";
import { textLink } from "@/components/link-styles";
import { NewestFishingReports } from "@/components/newest-fishing-reports";
import { PhotoSlot } from "@/components/photo-slot";
import { WhatWeTeach } from "@/components/what-we-teach";
import { WhosTeaching } from "@/components/whos-teaching";
import { content } from "@/content";
import { pageMetadata } from "@/page-metadata";

export function generateMetadata(): Metadata {
  // The headline as its title, and the school's own description.
  return pageMetadata({ title: content.homePage().headline, href: "/" });
}

/**
 * The home page: the top (its photo, headline and doors), then Who's
 * teaching, What we teach, Levels, the newest fishing reports while they
 * are recent, and the closing section.
 */
export default function Home() {
  const { headline, supportingLine, hero, whosLearning } = content.homePage();
  const { signUpUrl } = content.siteSettings();

  return (
    <>
      {/* One wide photo across the page, then the headline and its line under it. */}
      <section
        aria-labelledby="headline"
        className="mx-auto flex max-w-page flex-col gap-gutter px-gutter py-section"
      >
        <PhotoSlot
          photo={hero}
          // The page width, less a gutter each side. Keep in step with
          // --container-page and --spacing-gutter in globals.css.
          sizes="(min-width: 72rem) 69.5rem, calc(100vw - 2.5rem)"
          preload
        />
        <div className="max-w-measure">
          <h1
            id="headline"
            className="text-display font-bold desktop:text-display-wide"
          >
            <ContentText value={headline} />
          </h1>
          <p className="mt-stack text-lead">
            <ContentText value={supportingLine} />
          </p>
        </div>
      </section>

      <section
        aria-labelledby="whos-learning"
        className="mx-auto max-w-page px-gutter pb-section"
      >
        <h2 id="whos-learning" className="mb-stack text-heading font-bold">
          <ContentText value={whosLearning.heading} />
        </h2>
        <DoorList doors={whosLearning.doors} />
        <p className="mt-stack">
          <ContentLink value={signUpUrl} className={textLink}>
            See all dates
          </ContentLink>
        </p>
      </section>

      <WhosTeaching />

      <WhatWeTeach />

      <LevelsSection />

      <NewestFishingReports />

      <ClosingSection />
    </>
  );
}
