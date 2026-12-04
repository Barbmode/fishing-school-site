// Every page of the fixture site (tests/fixtures/content), for the tests that
// check something on each one.

import { freshReport } from "./fresh-report";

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
  "/fishing-reports/fixture-old-report",
  `/fishing-reports/${freshReport.slug}`,
  "/contact",
  "/policies",
];

/** An address with no page, which shows the not-found page. */
export const unknownRoute = "/no-such-page";
