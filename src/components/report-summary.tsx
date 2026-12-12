import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { PhotoSlot } from "@/components/photo-slot";
import { longDate, type FishingReportSummary } from "@/content";
import { fishingReportHref } from "@/navigation";

type ReportSummaryProps = {
  report: FishingReportSummary;
  /** The level of the headline, under the heading of where it is listed. */
  headingLevel: 2 | 3;
};

/**
 * A fishing report as a list or the home page shows it: its photo beside
 * its date, its headline linking to its page, and its first lines.
 */
export function ReportSummary({ report, headingLevel }: ReportSummaryProps) {
  const { slug, date, headline, photo, firstLines } = report;
  const Headline = `h${headingLevel}` as const;

  return (
    <div className="flex items-start gap-gutter">
      {/* Keep in step with --container-thumbnail and --container-portrait in globals.css. */}
      <div className="w-thumbnail shrink-0 desktop:w-portrait">
        <PhotoSlot photo={photo} sizes="(min-width: 60rem) 10rem, 6rem" small />
      </div>
      {/* A word too long for the space beside the photo, such as a web address, breaks to fit. */}
      <div className="flex min-w-flush flex-col items-start gap-tight wrap-anywhere">
        <p>
          <time dateTime={date}>{longDate(date)}</time>
        </p>
        <Headline className="text-lead font-bold">
          <Link href={fishingReportHref(slug)} className={textLink}>
            <ContentText value={headline} />
          </Link>
        </Headline>
        <p className="line-clamp-3">
          <ContentText value={firstLines} />
        </p>
      </div>
    </div>
  );
}
