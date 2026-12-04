import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import { daysOld } from "./dates.ts";
import {
  ContentError,
  displayPath,
  problemsFromIssues,
  type ContentProblem,
} from "./errors.ts";
import { readMarkdown } from "./files.ts";
import {
  firstLines,
  isEmpty,
  readMarkdownText,
  type MarkdownText,
} from "./markdown.ts";
import {
  fishingReportSchema,
  fishingReportSlugPattern,
  type Photo,
  type SchemaContext,
} from "./schemas.ts";

/** A fishing report: one Markdown file in content/fishing-reports. */
export type FishingReport = {
  /** The file's name without ".md", and the report's web address under /fishing-reports. */
  slug: string;
  /** The day it was written, like 2026-06-30. */
  date: string;
  headline: string;
  photo: Photo;
  /** Its text. */
  body: MarkdownText;
  /** The start of its text as plain text, for where a page lists reports. */
  firstLines: string;
};

/** A report as a list shows it: all but its full text. */
export type FishingReportSummary = Omit<FishingReport, "body">;

export function fishingReportSummary({
  slug,
  date,
  headline,
  photo,
  firstLines,
}: FishingReport): FishingReportSummary {
  return { slug, date, headline, photo, firstLines };
}

/**
 * Every fishing report in a folder, newest first; reports from the same day
 * in order of their file names. A missing folder has no reports. Files whose
 * names start with a dot, such as .gitkeep, are not reports.
 */
export function readFishingReports(
  folder: string,
  context: SchemaContext,
  { wordsFile }: { wordsFile: string },
): FishingReport[] {
  if (!existsSync(folder)) return [];
  const problems: ContentProblem[] = [];
  const shownFolder = displayPath(folder);

  const reports = readdirSync(folder, { withFileTypes: true })
    .filter(({ name }) => !name.startsWith("."))
    .flatMap((entry): FishingReport[] => {
      const file = path.join(folder, entry.name);
      const shown = displayPath(file);
      if (entry.isDirectory()) {
        problems.push({
          file: shown,
          message: `is a folder, but fishing reports go straight in ${shownFolder}, so it would not show on the site`,
        });
        return [];
      }
      if (!entry.name.endsWith(".md")) {
        problems.push({
          file: shown,
          message:
            'is not a fishing report, so it would not show on the site. A report is a Markdown file whose name ends in ".md", like redfish-on-the-flats.md. Photos go in the public/photos folder',
        });
        return [];
      }
      const slug = entry.name.slice(0, -".md".length);
      if (!fishingReportSlugPattern.test(slug)) {
        problems.push({
          file: shown,
          message:
            "has a name that isn't small letters, numbers and hyphens. Rename it like redfish-on-the-flats.md; the name is the report's web address",
        });
        return [];
      }
      const report = readReport(file, shown, slug, context, wordsFile);
      problems.push(...report.problems);
      return report.found ? [report.found] : [];
    });

  if (problems.length > 0) throw new ContentError(problems);
  return reports.sort(
    (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug),
  );
}

function readReport(
  file: string,
  shown: string,
  slug: string,
  context: SchemaContext,
  wordsFile: string,
): { found: FishingReport | null; problems: ContentProblem[] } {
  let read;
  try {
    read = readMarkdown(file, shown);
  } catch (error) {
    if (!(error instanceof ContentError)) throw error;
    return { found: null, problems: error.problems };
  }
  const { frontMatter, body, bodyLine } = read;

  if (frontMatter === undefined) {
    return {
      found: null,
      problems: [
        {
          file: shown,
          message: `must start with its date, headline and photo between two "---" lines, like the example in ${wordsFile}`,
        },
      ],
    };
  }

  const problems: ContentProblem[] = [];
  const result = fishingReportSchema(context).safeParse(frontMatter, {
    reportInput: true,
  });
  if (!result.success) {
    problems.push(...problemsFromIssues(shown, result.error.issues));
  }
  const text = readMarkdownText(body, {
    file: shown,
    field: "body",
    firstLine: bodyLine,
  });
  problems.push(...text.problems);
  if (isEmpty(text.tree)) {
    problems.push({
      file: shown,
      field: "body",
      message: 'is empty. Write the report below the second "---" line',
    });
  }

  if (!result.success || problems.length > 0) return { found: null, problems };
  return {
    found: {
      slug,
      ...result.data,
      body: text.tree,
      firstLines: firstLines(text.tree),
    },
    problems: [],
  };
}

/**
 * The newest report, if the home page shows it at a moment: until it is
 * more than `showForDays` days old on Tampa Bay's calendar. Otherwise null,
 * so an old report is never shown as the latest.
 */
export function fishingReportShowing<Report extends { date: string }>(
  newest: Report | null,
  moment: Date,
  showForDays: number,
): Report | null {
  return newest && daysOld(newest.date, moment) <= showForDays ? newest : null;
}
