import type { Metadata } from "next";

import { ContentText } from "@/components/content-text";
import { ReportSummary } from "@/components/report-summary";
import { content, fishingReportSummary } from "@/content";
import { fishingReportsHref } from "@/navigation";
import { pageMetadata } from "@/page-metadata";

export function generateMetadata(): Metadata {
  const { title, intro } = content.fishingReportsPage();
  return pageMetadata({ title, description: intro, href: fishingReportsHref });
}

/** The fishing reports page: every report, newest first, each linking to its own page. */
export default function FishingReportsPage() {
  const { title, intro, noReports } = content.fishingReportsPage();
  const reports = content.fishingReports();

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
      {reports.length === 0 ? (
        <p>
          <ContentText value={noReports} />
        </p>
      ) : (
        <ul className="flex max-w-measure flex-col gap-section">
          {reports.map((report) => (
            <li key={report.slug}>
              <ReportSummary
                report={fishingReportSummary(report)}
                headingLevel={2}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
