// Writes the fixture fishing report dated the day the browser tests run (see
// tests/e2e/fresh-report.ts). Playwright runs this before it builds the site;
// see playwright.config.ts.
//
// Usage: node tests/e2e/write-fresh-report.ts
import { writeFileSync } from "node:fs";
import path from "node:path";

import { freshReport, freshReportDate, freshReportFile } from "./fresh-report.ts";

writeFileSync(
  path.join(
    import.meta.dirname,
    `../fixtures/content/fishing-reports/${freshReport.slug}.md`,
  ),
  freshReportFile(freshReportDate()),
);
