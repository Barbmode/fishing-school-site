// Every page of the fixture site (tests/fixtures/content), for the tests that
// check something on each one.

import { freshReport } from "./fresh-report";

/**
 * The pages of the fixture fishing reports dated long ago, which are
 * committed with the fixture content, unlike the fresh report.
 */
export function committedReportRoutes() {
  return ["fixture-old-report", "fixture-older-report", "fixture-oldest-report"].map(
    (slug) => `/fishing-reports/${slug}`,
  );
}

/** Every page's address: one for each kind of page, each subject and each fishing report. */
export const everyRoute = [
  "/",
  "/classes",
  "/classes/adults",
  "/classes/families",
  "/classes/kids",
  "/classes/fishing",
  "/classes/running-a-boat",
  "/classes/conservation",
  "/classes/gear",
  "/about",
  "/questions",
  "/levels",
  "/where-we-meet",
  "/fishing-reports",
  ...committedReportRoutes(),
  `/fishing-reports/${freshReport.slug}`,
  "/contact",
  "/policies",
];

/** An address with no page, which shows the not-found page. */
export const unknownRoute = "/no-such-page";
