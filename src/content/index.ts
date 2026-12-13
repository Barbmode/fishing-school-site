import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import type { z } from "zod";

import {
  ContentError,
  describe,
  displayPath,
  fileError,
  problemsFromIssues,
  type ContentProblem,
} from "./errors.ts";
import { readMarkdown, readYaml } from "./files.ts";
import { readFishingReports, type FishingReport } from "./fishing-reports.ts";
import { findLevel, levelsWithClasses } from "./levels.ts";
import { findInstructors } from "./people.ts";
import { findLocation } from "./places.ts";
import { readPolicies, type Policy } from "./policies.ts";
import {
  placeholderList,
  placeholdersIn,
  type FoundPlaceholder,
} from "./placeholders.ts";
import {
  aboutPageSchema,
  classPageSchema,
  classesPageSchema,
  contactPageSchema,
  emailCaptureSchema,
  fishingReportsPageSchema,
  homePageSchema,
  instructorsSchema,
  levelsSchema,
  locationsSchema,
  notFoundPageSchema,
  noticeSchema,
  policiesPageSchema,
  proofLinesSchema,
  questionsSchema,
  siteSettingsSchema,
  subjectListSchema,
  subjectSchema,
  type AboutPage,
  type ClassPage,
  type ClassesPage,
  type ClassesView,
  type ContactPage,
  type EmailCapture,
  type FishingReportsPage,
  type HomePage,
  type Instructor,
  type LevelsPage,
  type Location,
  type LocationsPage,
  type NotFoundPage,
  type Notice,
  type PoliciesPage,
  type Question,
  type Questions,
  type SchemaContext,
  type SiteSettings,
  type Subject,
} from "./schemas.ts";

export { longDate, schoolDate, startOfNextSchoolDay } from "./dates.ts";
export { ContentError, type ContentProblem } from "./errors.ts";
export {
  fishingReportsShowing,
  fishingReportSummary,
  homeReportLimit,
  type FishingReport,
  type FishingReportSummary,
} from "./fishing-reports.ts";
export type { MarkdownText } from "./markdown.ts";
export { noticeShowing } from "./notice.ts";
export type { ClassTowardLevel } from "./levels.ts";
export { forHowMany } from "./people.ts";
export { policyIds, type Policy, type PolicyId } from "./policies.ts";
export { lowestStartingPrice } from "./prices.ts";
export {
  isPlaceholder,
  placeholderList,
  splitPlaceholders,
  type FoundPlaceholder,
  type TextPart,
} from "./placeholders.ts";
export {
  audiences,
  classesViews,
  type AboutPage,
  featuredQuestionLimit,
  type Audience,
  type ClassPage,
  type ClassesPage,
  type ClassesView,
  type ClassVersion,
  type ContactPage,
  type EmailCapture,
  type FishingReportsPage,
  type HomePage,
  type Instructor,
  type Level,
  type LevelsPage,
  type Location,
  type LocationsPage,
  type NotFoundPage,
  type OneOrSeveral,
  type Notice,
  type Photo,
  type PhotoWithTwoShapes,
  type PoliciesPage,
  type Question,
  type Questions,
  type SiteSettings,
  type StartingPrice,
  type Subject,
  type SubjectLink,
  type Undecided,
} from "./schemas.ts";

export type ContentOptions = {
  /** The content folder. */
  dir: string;
  /**
   * The folder photos are served from, to check each photo exists. Null
   * where photos can't be checked; they were checked when the site was built.
   */
  publicDir: string | null;
};

type Env = Readonly<Record<string, string | undefined>>;

/**
 * Where the content lives, for the content checks run from the project
 * folder, such as `npm run content:check`. They always check photo files.
 * `CONTENT_DIR` points them at another content folder, such as the test
 * fixtures; paths are relative to the project folder.
 */
export function contentOptionsFrom(env: Env): ContentOptions {
  return {
    // The override is only for tests, so it is kept out of the server bundle.
    dir: env.CONTENT_DIR
      ? path.resolve(/* turbopackIgnore: true */ env.CONTENT_DIR)
      : path.join(process.cwd(), "content"),
    // Only checked for photo files, which are served from here, not bundled.
    publicDir: path.join(/* turbopackIgnore: true */ process.cwd(), "public"),
  };
}

/**
 * Where the site reads its content, under `next dev`, `next build` or the
 * live server: as for the content checks, except that the live server
 * doesn't check photo files.
 */
export function siteContentOptionsFrom(env: Env): ContentOptions {
  const options = contentOptionsFrom(env);
  return isLiveServer(env) ? { ...options, publicDir: null } : options;
}

/**
 * Whether this Next.js process is the live site's server, rebuilding a page
 * on its own (as it does when a new day starts, for the notice). The host
 * serves photos separately, so the server can't see them; they were checked
 * by the build. `next build` also runs in production mode, but says it is
 * building. Only for the site's own content: a script run with NODE_ENV set
 * to production would look the same.
 */
function isLiveServer(env: Env) {
  return (
    env.NODE_ENV === "production" &&
    env.NEXT_PHASE !== "phase-production-build"
  );
}

export type Content = ReturnType<typeof createContent>;

/** Reads, validates and returns the site's content from one content folder. */
export function createContent({ dir, publicDir }: ContentOptions) {
  const context: SchemaContext = {
    photoExists: (src) =>
      publicDir === null || existsSync(path.join(publicDir, src)),
  };

  function load<T extends z.ZodType>(name: string, schema: T): z.output<T> {
    const file = path.join(dir, name);
    const shown = displayPath(file);
    const result = schema.safeParse(readYaml(file, shown), {
      reportInput: true,
    });
    if (!result.success) {
      throw new ContentError(problemsFromIssues(shown, result.error.issues));
    }
    return result.data;
  }

  /**
   * Runs one loader, adding its problems to a list instead of throwing, so
   * every problem with the content can be told at once. Null if it failed.
   */
  function loadOrNote<T>(loadOne: () => T, problems: ContentProblem[]) {
    try {
      return loadOne();
    } catch (error) {
      if (!(error instanceof ContentError)) throw error;
      problems.push(...error.problems);
      return null;
    }
  }

  /** Everyone who teaches at the school, in content order. */
  function loadInstructors(): Instructor[] {
    return load("instructors.yaml", instructorsSchema(context)).instructors;
  }

  /** The levels in order, and the words that go with them. */
  function loadLevels() {
    return load("levels.yaml", levelsSchema(context));
  }

  /** The places where classes meet, in order, and the words that go with them. */
  function loadLocations() {
    return load("locations.yaml", locationsSchema);
  }

  /**
   * Every subject, in the order the classes list gives them. The list and the
   * files in the subjects folder must match, so no subject is lost. Each
   * subject comes with the instructors its file names, its level and where
   * it meets.
   */
  function loadSubjects(): Subject[] {
    const { subjects: slugs } = load("classes.yaml", subjectListSchema);
    const problems: ContentProblem[] = [];

    const subjects = slugs.flatMap((slug) => {
      const subject = loadOrNote(
        () => load(`subjects/${slug}.yaml`, subjectSchema(context)),
        problems,
      );
      return subject ? [{ slug, ...subject }] : [];
    });

    const folder = path.join(dir, "subjects");
    const list = displayPath(path.join(dir, "classes.yaml"));
    const files = existsSync(folder) ? readdirSync(folder) : [];
    for (const file of files) {
      const shown = displayPath(path.join(folder, file));
      if (file.endsWith(".yaml")) {
        if (!slugs.includes(file.slice(0, -".yaml".length))) {
          problems.push({
            file: shown,
            message: `is not in the "subjects" list in ${list}, so it would not show on the site. Add it to the list, or remove the file`,
          });
        }
      } else if (/\.ya?ml$/i.test(file)) {
        // Otherwise it would never be read, and nothing would say why.
        problems.push({
          file: shown,
          message: 'must end in ".yaml", like fishing.yaml',
        });
      }
    }

    // Only once the instructors, levels and places themselves load can a
    // subject's be found.
    const instructors = loadOrNote(loadInstructors, problems);
    const levels = loadOrNote(loadLevels, problems)?.levels ?? null;
    const locations = loadOrNote(loadLocations, problems)?.locations ?? null;
    const instructorsFile = displayPath(path.join(dir, "instructors.yaml"));
    const levelsFile = displayPath(path.join(dir, "levels.yaml"));
    const locationsFile = displayPath(path.join(dir, "locations.yaml"));
    const linked = subjects.map(({ takeNext, ...subject }): Subject => {
      const file = displayPath(path.join(folder, `${subject.slug}.yaml`));
      const { found, problems: unknown } = findInstructors(
        subject.instructors,
        instructors ?? [],
        { classFile: file, instructorsFile },
      );
      if (instructors) problems.push(...unknown);
      const level = findLevel(subject.level, levels ?? [], {
        classFile: file,
        levelsFile,
      });
      if (levels) problems.push(...level.problems);
      const location = findLocation(subject.location, locations ?? [], {
        classFile: file,
        locationsFile,
      });
      if (locations) problems.push(...location.problems);
      const withReferences = {
        ...subject,
        instructors: found,
        level: level.found,
        location: location.found,
      };

      if (takeNext === undefined) return withReferences;
      const next = subjects.find(({ slug }) => slug === takeNext);
      if (takeNext === subject.slug) {
        problems.push({
          file,
          field: "takeNext",
          message: "names this subject itself; suggest a different one",
        });
      } else if (!slugs.includes(takeNext)) {
        problems.push({
          file,
          field: "takeNext",
          message: `names "${takeNext}", but there is no such subject. Use one from the "subjects" list in ${list}: ${orList(slugs.filter((slug) => slug !== subject.slug))}`,
        });
      } else if (next) {
        const { slug, name, summary } = next;
        return { ...withReferences, takeNext: { slug, name, summary } };
      }
      return withReferences;
    });

    if (problems.length > 0) throw new ContentError(problems);
    return linked;
  }

  /**
   * The subjects' names, to check references to them. Null when the list has
   * a problem, which is reported with its own file, so the references can't
   * be checked but the rest of the referring file still is.
   */
  function subjectNames(): string[] | null {
    try {
      return load("classes.yaml", subjectListSchema).subjects;
    } catch (error) {
      if (error instanceof ContentError) return null;
      throw error;
    }
  }

  /** One loader per kind of content. */
  const loaders = {
    siteSettings: (): SiteSettings => load("site.yaml", siteSettingsSchema),
    homePage: (): HomePage => load("home.yaml", homePageSchema(context)),
    notFoundPage: (): NotFoundPage =>
      load("not-found.yaml", notFoundPageSchema),
    classesPage: (): ClassesPage => load("classes.yaml", classesPageSchema),
    /** The words every class page shares. */
    classPage: (): ClassPage => load("class-page.yaml", classPageSchema),
    /** The contact page's words. The phone number and email are site settings. */
    contactPage: (): ContactPage => load("contact.yaml", contactPageSchema),
    /**
     * The words of the "Email me new dates" form. Whether it shows is the
     * emailCapture site setting.
     */
    emailCapture: (): EmailCapture =>
      load("email-capture.yaml", emailCaptureSchema),
    aboutPage: (): AboutPage => load("about.yaml", aboutPageSchema),
    /**
     * The proof lines, in content order: plain sentences a parent can check,
     * shown on the home page and About us. Empty while there are none.
     */
    proofLines: (): string[] =>
      load("proof-lines.yaml", proofLinesSchema).proofLines,
    instructors: loadInstructors,
    /** The words that go with the levels on the home page, the levels page and class pages. */
    levelsPage: (): LevelsPage => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { levels, ...words } = loadLevels();
      return words;
    },
    /** The levels in order, each with the classes that count toward it. */
    levels: () => levelsWithClasses(loadLevels().levels, loadSubjects()),
    /** The words that go with the places on Where we meet and class pages. */
    locationsPage: (): LocationsPage => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { locations, ...words } = loadLocations();
      return words;
    },
    /** The places where classes meet, in order. */
    locations: (): Location[] => loadLocations().locations,
    /**
     * The subjects in one view of the classes list: every subject, or only
     * those with a class version for one audience.
     */
    subjects: (view: ClassesView = "everyone"): Subject[] =>
      loadSubjects().filter(
        ({ versions }) =>
          view === "everyone" ||
          versions.some(({ audience }) => audience === view),
      ),
    /** Every question and answer, grouped by topic, and the words around them. */
    questions: (): Questions =>
      load("questions.yaml", questionsSchema({ subjects: subjectNames() })),
    /**
     * The notice as posted in its file, whatever its date, or null when the
     * file has none. `noticeShowing` says whether it shows at a moment.
     */
    postedNotice: (): Notice | null => load("notice.yaml", noticeSchema),
    /**
     * The words on the fishing reports page, each report's page and the home
     * page, and how many days the newest report shows on the home page.
     */
    fishingReportsPage: (): FishingReportsPage =>
      load("fishing-reports.yaml", fishingReportsPageSchema),
    /** The policies page's title and intro. */
    policiesPage: (): PoliciesPage => load("policies.yaml", policiesPageSchema),
    /** The waiver, privacy and photo consent policies, in the page's order. */
    policies: (): Policy[] =>
      readPolicies(path.join(dir, "policies"), {
        wordsFile: displayPath(path.join(dir, "policies.yaml")),
      }),
    /** Every fishing report, newest first. */
    fishingReports: (): FishingReport[] =>
      readFishingReports(path.join(dir, "fishing-reports"), context, {
        wordsFile: displayPath(path.join(dir, "fishing-reports.yaml")),
      }),
  };

  /** Every question, in the order of the questions file. */
  const allQuestions = () =>
    loaders.questions().topics.flatMap(({ questions }) => questions);

  /** Loads every content file and throws one ContentError listing every problem found. */
  function validate(): void {
    const problems = Object.values(loaders).flatMap((loadOne) => {
      try {
        loadOne();
        return [];
      } catch (error) {
        if (error instanceof ContentError) return error.problems;
        throw error;
      }
    });
    // Some content is read by more than one loader, such as the classes
    // list, which gives the order of the subjects. Say each problem once.
    const unique = new Map(
      problems.map((problem) => [describeKey(problem), problem]),
    );
    if (unique.size > 0) throw new ContentError([...unique.values()]);
  }

  /**
   * Every placeholder left in the content folder, file by file in
   * alphabetical order, each in the order it appears in its file. Only YAML
   * and Markdown files are searched, since the site reads no others, and only
   * their values, so the bracketed examples in comments are left out.
   */
  function placeholders(): FoundPlaceholder[] {
    if (!existsSync(dir)) {
      throw fileError(displayPath(dir), "this folder is missing");
    }
    return readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => path.join(entry.parentPath, entry.name))
      .sort()
      .flatMap((file) => {
        const shown = displayPath(file);
        let found: Omit<FoundPlaceholder, "file">[] = [];
        if (file.endsWith(".yaml")) {
          found = placeholdersIn(readYaml(file, shown));
        } else if (file.endsWith(".md")) {
          const { frontMatter, body } = readMarkdown(file, shown);
          found = [
            ...placeholdersIn(frontMatter),
            ...placeholdersIn(body, ["body"]),
          ];
        }
        return found.map((one) => ({ file: shown, ...one }));
      });
  }

  return {
    ...loaders,

    /** The subject with this slug, for its page, or undefined if there is none. */
    subject(slug: string): Subject | undefined {
      return loadSubjects().find((subject) => subject.slug === slug);
    },

    /** The fishing report with this slug, for its page, or undefined if there is none. */
    fishingReport(slug: string): FishingReport | undefined {
      return loaders.fishingReports().find((report) => report.slug === slug);
    },

    /** The featured questions, for the home page, in the order of the questions file. */
    featuredQuestions(): Question[] {
      return allQuestions().filter(({ featured }) => featured);
    },

    /** The questions about one subject's class, for its page, in the order of the questions file. */
    questionsAbout(slug: string): Question[] {
      return allQuestions().filter((question) => question.class === slug);
    },

    validate,
    placeholders,

    /**
     * Whether the site is ready to launch: only when the content is valid and
     * no placeholder is left, so an undecided fact can't go live. The message
     * says so, or lists what must be done first.
     */
    launchCheck(): { ready: boolean; message: string } {
      try {
        validate();
      } catch (error) {
        if (!(error instanceof ContentError)) throw error;
        return {
          ready: false,
          message: [
            "Not ready to launch: fix these problems with the content first.",
            ...error.problems.map(describe),
          ].join("\n"),
        };
      }
      const found = placeholders();
      return found.length === 0
        ? {
            ready: true,
            message: "Ready to launch: no placeholders left in the content.",
          }
        : {
            ready: false,
            message: [
              "Not ready to launch: fill in every placeholder below, then run the launch check again.",
              placeholderList(found),
            ].join("\n"),
          };
    },
  };
}

/** "running-a-boat, fishing or gear". */
function orList(words: readonly string[]) {
  return words.length < 2
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} or ${words.at(-1)}`;
}

function describeKey({ file, field, message }: ContentProblem) {
  return JSON.stringify([file, field, message]);
}

/**
 * The site's content. Pages and components get content only through this
 * object; they never read content files themselves.
 */
export const content: Content = createContent(
  siteContentOptionsFrom(process.env),
);
