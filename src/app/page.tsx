import type { Metadata } from "next";

import { CommonQuestions } from "@/components/common-questions";
import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { DoorList } from "@/components/door-list";
import { FishingReportTeaser } from "@/components/fishing-report-teaser";
import { LevelsSection } from "@/components/levels-section";
import { textLink } from "@/components/link-styles";
import { PhotoSlot } from "@/components/photo-slot";
import { PickADate } from "@/components/pick-a-date";
import { SubjectTiles } from "@/components/subject-tiles";
import { WhereWeMeetSection } from "@/components/where-we-meet-section";
import { WhosTeaching } from "@/components/whos-teaching";
import { content } from "@/content";
import { pageMetadata } from "@/page-metadata";

export function generateMetadata(): Metadata {
  // The headline as its title, and the school's own description.
  return pageMetadata({ title: content.homePage().headline, href: "/" });
}

export default function Home() {
  const { headline, supportingLine, hero, whosLearning, whatWeTeach } =
    content.homePage();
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

      <section aria-labelledby="what-we-teach" className="bg-band-tint">
        <div className="mx-auto max-w-page px-gutter py-section">
          <h2 id="what-we-teach" className="mb-stack text-heading font-bold">
            <ContentText value={whatWeTeach.heading} />
          </h2>
          <SubjectTiles subjects={content.subjects()} headingLevel={3} />
        </div>
      </section>

      <LevelsSection />

      {/* On desktop, "Who's teaching" and the fishing report share a row. */}
      <div className="bg-band-tint">
        <div className="mx-auto grid max-w-page gap-section px-gutter py-section desktop:grid-cols-2">
          <WhosTeaching />
          <FishingReportTeaser />
        </div>
      </div>

      <WhereWeMeetSection />

      <CommonQuestions />

      <PickADate />
    </>
  );
}
