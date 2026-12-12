import { cacheLife } from "next/cache";
import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { ReportSummary } from "@/components/report-summary";
import { untilNextSchoolDay } from "@/components/until-next-school-day";
import {
  content,
  fishingReportShowing,
  fishingReportSummary,
  type FishingReportSummary,
  type FishingReportsPage,
} from "@/content";
import { fishingReportsHref } from "@/navigation";

/**
 * The home page's fishing report, on a band of its own: the newest report's
 * photo, date, headline and first lines, and a link to every report. Only
 * while the newest report is recent; otherwise the section is left out, band
 * and all, so no empty space is left where it was.
 */
export function FishingReportTeaser() {
  // Read outside the cache, so the newest report as written is part of the
  // cache's key. Otherwise `next dev` would keep showing it as it was before
  // an edit, until the next midnight.
  const [newest] = content.fishingReports();
  return (
    <TeaserToday
      newest={newest ? fishingReportSummary(newest) : null}
      words={content.fishingReportsPage().home}
    />
  );
}

type TeaserTodayProps = {
  newest: FishingReportSummary | null;
  words: FishingReportsPage["home"];
};

/**
 * The newest report, if it is recent enough to show today on Tampa Bay. The
 * page is built again when the next day starts there, so a report that has
 * grown too old leaves the home page then, with no new deploy.
 */
async function TeaserToday({ newest, words }: TeaserTodayProps) {
  "use cache";
  // The time the page is built or rebuilt.
  const now = new Date();
  cacheLife(untilNextSchoolDay(now));

  const report = fishingReportShowing(newest, now, words.showForDays);
  if (!report) return null;

  return (
    <section aria-labelledby="fishing-report" className="bg-band-tint">
      <div className="mx-auto flex max-w-page flex-col items-start gap-stack px-gutter py-section">
        <h2 id="fishing-report" className="text-heading font-bold">
          <ContentText value={words.heading} />
        </h2>
        {/* At the reading width, so its first lines don't run across the page. */}
        <div className="max-w-measure">
          <ReportSummary report={report} headingLevel={3} />
        </div>
        <Link href={fishingReportsHref} className={textLink}>
          <ContentText value={words.link} />
        </Link>
      </div>
    </section>
  );
}
