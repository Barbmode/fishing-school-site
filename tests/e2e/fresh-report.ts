// The fixture fishing report dated the day the browser tests run, so the home
// page shows it as the newest. tests/e2e/write-fresh-report.ts writes it into
// tests/fixtures/content/fishing-reports before the build; it isn't committed.

import { schoolDate } from "../../src/content/dates.ts";

export const freshReport = {
  slug: "fixture-fresh-report",
  headline: "Fixture fresh report",
  photo: "Fixture photo for the fresh report",
  firstLines: "Fixture first lines of the fresh report.",
  /** Its second paragraph, which only its own page shows. */
  more: "Fixture second paragraph of the fresh report.",
};

/** The day the tests began on Tampa Bay (see tests/e2e/servers.ts): the report's date. */
export function freshReportDate() {
  const began = process.env.E2E_BEFORE_BUILD;
  return schoolDate(began ? new Date(began) : new Date());
}

/**
 * The report's file, dated `date`, like 2026-06-30, with its photo to come,
 * or with the photo at `src`, like /photos/boat.jpg.
 */
export function freshReportFile(date: string, src?: string) {
  return `---
date: ${date}
headline: ${freshReport.headline}
photo:
  description: ${freshReport.photo}
  aspectRatio: "1:1"${src ? `\n  src: ${src}` : ""}
---
${freshReport.firstLines}

${freshReport.more}
`;
}
