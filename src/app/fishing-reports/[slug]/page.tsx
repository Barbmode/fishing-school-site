import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { Markdown } from "@/components/markdown";
import { PhotoSlot } from "@/components/photo-slot";
import { content, longDate } from "@/content";
import { fishingReportHref, fishingReportsHref } from "@/navigation";
import { pageMetadata } from "@/page-metadata";

type ReportPageProps = PageProps<"/fishing-reports/[slug]">;

/**
 * Stands in for a report while there are none, because Next.js must build at
 * least one page here. It shows "page not found". A report's file name can't
 * have underscores, so no report can have this name.
 */
const noReportsYet = "__no-reports-yet__";

/** One page per fishing report, each built ahead of time. */
export function generateStaticParams() {
  const reports = content.fishingReports();
  return reports.length > 0
    ? reports.map(({ slug }) => ({ slug }))
    : [{ slug: noReportsYet }];
}

/** The report a page is for. An address with no report shows "page not found". */
async function reportFor({ params }: ReportPageProps) {
  const report = content.fishingReport((await params).slug);
  if (!report) notFound();
  return report;
}

export async function generateMetadata(props: ReportPageProps): Promise<Metadata> {
  const { slug, headline, firstLines } = await reportFor(props);
  return pageMetadata({
    title: headline,
    description: firstLines,
    href: fishingReportHref(slug),
  });
}

/** A fishing report's page: its date, headline, photo and the report itself. */
export default async function FishingReportPage(props: ReportPageProps) {
  const { date, headline, photo, body } = await reportFor(props);
  const { backLink } = content.fishingReportsPage();

  return (
    <article className="mx-auto flex max-w-page flex-col gap-stack px-gutter py-section">
      <p>
        <Link href={fishingReportsHref} className={textLink}>
          <span aria-hidden="true">←&nbsp;</span>
          <ContentText value={backLink} />
        </Link>
      </p>
      <div className="flex max-w-measure flex-col gap-snug">
        <p>
          <time dateTime={date}>{longDate(date)}</time>
        </p>
        <h1 className="text-display font-bold desktop:text-display-wide">
          <ContentText value={headline} />
        </h1>
      </div>
      <div className="max-w-measure">
        <PhotoSlot
          photo={photo}
          // As wide as the text on desktop, full width on a phone. Keep in
          // step with --container-measure in globals.css.
          sizes="(min-width: 60rem) 40rem, 100vw"
          preload
        />
      </div>
      <Markdown text={body} headingLevel={2} />
    </article>
  );
}
