// Writes the fixture fishing report dated the day the browser tests run (see
// tests/e2e/fresh-report.ts). Playwright runs this before it builds the site;
// see playwright.config.ts.
//
// Usage: node tests/e2e/write-fresh-report.ts
import { writeFileSync } from "node:fs";
import path from "node:path";

import { schoolDate } from "../../src/content/dates.ts";
import { freshReport, freshReportFile } from "./fresh-report.ts";

// The moment the tests began (see tests/e2e/servers.ts), so the tests know
// the date this writes.
const began = process.env.E2E_BEFORE_BUILD;
const date = schoolDate(began ? new Date(began) : new Date());

writeFileSync(
  path.join(
    import.meta.dirname,
    `../fixtures/content/fishing-reports/${freshReport.slug}.md`,
  ),
  freshReportFile(date),
);
