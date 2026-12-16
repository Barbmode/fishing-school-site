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
      {/*
        One photo edge to edge, then the headline on a slate panel. On
        desktop the panel rides up over the photo's bottom edge; on a phone it
        sits under it, full width.
      */}
      <section aria-labelledby="headline">
        <PhotoSlot photo={hero} sizes="100vw" bleed preload />
        <div className="mx-auto max-w-page desktop:px-gutter">
          <div className="relative bg-ink px-gutter py-section text-ground desktop:-mt-overlap desktop:max-w-headline desktop:rounded-panel desktop:px-section">
            <h1
              id="headline"
              className="font-display text-display font-heavy desktop:text-display-wide"
            >
              <ContentText value={headline} />
            </h1>
            <p className="mt-stack text-lead text-on-ink-soft">
              <ContentText value={supportingLine} />
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="whos-learning"
        className="mx-auto max-w-page px-gutter py-section desktop:pb-section-wide"
      >
        <h2 id="whos-learning" className="mb-stack text-heading font-heavy">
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
