import { cacheLife } from "next/cache";
import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { PhotoSlot } from "@/components/photo-slot";
import { untilNextSchoolDay } from "@/components/until-next-school-day";
import {
  content,
  fishingReportsShowing,
  fishingReportSummary,
  homeReportLimit,
  longDate,
  type FishingReportSummary,
  type FishingReportsPage,
} from "@/content";
import { fishingReportHref, fishingReportsHref } from "@/navigation";

/**
 * The home page's fishing reports, on a band of their own: up to the three
 * newest as photo cards, the newest largest, and a link to every report.
 * Only while the newest is recent; otherwise the section is left out, band
 * and all, so no empty space is left where it was.
 */
export function NewestFishingReports() {
  // Read outside the cache, so the reports as written are part of the
  // cache's key. Otherwise `next dev` would keep showing them as they were
  // before an edit, until the next midnight.
  const newestFirst = content
    .fishingReports()
    .slice(0, homeReportLimit)
    .map(fishingReportSummary);
  return (
    <ReportsToday
      newestFirst={newestFirst}
      words={content.fishingReportsPage().home}
    />
  );
}

type ReportsTodayProps = {
  /** The newest reports, newest first. */
  newestFirst: FishingReportSummary[];
  words: FishingReportsPage["home"];
};

/**
 * The newest reports, if the newest is recent enough to show today on Tampa
 * Bay. The page is built again when the next day starts there, so reports
 * that have grown too old leave the home page then, with no new deploy.
 */
async function ReportsToday({ newestFirst, words }: ReportsTodayProps) {
  "use cache";
  // The time the page is built or rebuilt.
  const now = new Date();
  cacheLife(untilNextSchoolDay(now));

  const reports = fishingReportsShowing(newestFirst, now, words.showForDays);
  if (reports.length === 0) return null;

  return (
    <section aria-labelledby="fishing-report" className="bg-band-tint">
      <div className="mx-auto flex max-w-page flex-col items-start gap-stack px-gutter py-section">
        <h2 id="fishing-report" className="text-heading font-heavy">
          <ContentText value={words.heading} />
        </h2>
        {/*
         * On desktop the newest takes two thirds of the row, with the others
         * in a column beside it; on a phone it takes the width, with the
         * others side by side under it.
         */}
        <ul className="grid w-full grid-cols-2 gap-gutter desktop:grid-cols-3">
          {reports.map((report, index) => (
            <ReportCard
              key={report.slug}
              report={report}
              newest={index === 0}
            />
          ))}
        </ul>
        <Link href={fishingReportsHref} className={textLink}>
          <ContentText value={words.link} />
        </Link>
      </div>
    </section>
  );
}

type ReportCardProps = {
  report: FishingReportSummary;
  /** Whether it is the newest, which is the largest and shows its first lines. */
  newest: boolean;
};

/**
 * One report as a photo card: its photo above its date and its headline,
 * which links to its page and stretches over the whole card, so tapping the
 * photo works too. The newest also shows its first lines.
 */
function ReportCard({ report, newest }: ReportCardProps) {
  const { slug, date, headline, photo, firstLines } = report;

  return (
    // A word too long for the card, such as a web address, breaks to fit.
    <li
      className={`relative flex min-w-flush flex-col gap-snug wrap-anywhere ${newest ? "col-span-2 desktop:row-span-2" : ""}`}
    >
      <PhotoSlot
        photo={photo}
        // The newest: two thirds of the page less a third of the gap on
        // desktop, the page width on a phone. The others: a third of the
        // page less the gaps on desktop, half of it less half the gap on a
        // phone. Each less a gutter each side. Keep in step with
        // --breakpoint-desktop, --container-page and --spacing-gutter in
        // globals.css.
        sizes={
          newest
            ? "(min-width: 72rem) 46rem, (min-width: 60rem) calc(66.67vw - 2.1rem), calc(100vw - 2.5rem)"
            : "(min-width: 72rem) 22.5rem, (min-width: 60rem) calc(33.33vw - 1.65rem), calc(50vw - 1.9rem)"
        }
        small={newest ? false : "on a phone"}
      />
      <p>
        <time dateTime={date}>{longDate(date)}</time>
      </p>
      <h3 className={newest ? "text-lead font-bold" : "font-bold"}>
        <Link
          href={fishingReportHref(slug)}
          className={`${textLink} after:absolute after:inset-flush`}
        >
          <ContentText value={headline} />
        </Link>
      </h3>
      {newest && (
        <p className="line-clamp-3">
          <ContentText value={firstLines} />
        </p>
      )}
    </li>
  );
}
