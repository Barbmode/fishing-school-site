import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import type { z } from "zod";

import {
  ContentError,
  describe,
  displayPath,
  fileError,
  orList,
  problemsFromIssues,
  type ContentProblem,
} from "./errors.ts";
import { readMarkdown, readYaml } from "./files.ts";
import { findLevel, numbered } from "./levels.ts";
import { findInstructors } from "./people.ts";
import {
  placeholderList,
  placeholdersIn,
  type FoundPlaceholder,
} from "./placeholders.ts";
import {
  aboutPageSchema,
  classPageSchema,
  classesPageSchema,
  homePageSchema,
  instructorsSchema,
  levelListSchema,
  levelsSchema,
  notFoundPageSchema,
  noticeSchema,
  questionsSchema,
  siteSettingsSchema,
  subjectListSchema,
  subjectSchema,
  type AboutPage,
  type ClassPage,
  type ClassesPage,
  type ClassesView,
  type HomePage,
  type Instructor,
  type Level,
  type Levels,
  type NotFoundPage,
  type Notice,
  type Question,
  type Questions,
  type SchemaContext,
  type SiteSettings,
  type Subject,
  type SubjectLink,
} from "./schemas.ts";

export { schoolDate, startOfNextSchoolDay } from "./dates.ts";
export { ContentError, type ContentProblem } from "./errors.ts";
export { noticeShowing } from "./notice.ts";
export { forHowMany } from "./people.ts";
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
  type HomePage,
  type Instructor,
  type Level,
  type Levels,
  type NotFoundPage,
  type OneOrSeveral,
  type Notice,
  type Photo,
  type Question,
  type Questions,
  type SiteSettings,
  type StartingPrice,
  type Subject,
  type SubjectLink,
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

  /** Everyone who teaches at the school, in content order. */
  function loadInstructors(): Instructor[] {
    return load("instructors.yaml", instructorsSchema(context)).instructors;
  }

  /** The levels, numbered in order, without the words around them. */
  function loadLevelList(): Level[] {
    return numbered(load("levels.yaml", levelListSchema).levels);
  }

  /**
   * Every subject, in the order the classes list gives them. The list and the
   * files in the subjects folder must match, so no subject is lost. Each
   * subject comes with its level and the instructors its file names.
   */
  function loadSubjects(): Subject[] {
    const { subjects: slugs } = load("classes.yaml", subjectListSchema);
    const problems: ContentProblem[] = [];

    const subjects = slugs.flatMap((slug) => {
      try {
        const subject = load(`subjects/${slug}.yaml`, subjectSchema(context));
        return [{ slug, ...subject }];
      } catch (error) {
        if (!(error instanceof ContentError)) throw error;
        problems.push(...error.problems);
        return [];
      }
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

    // Only once the instructors themselves load can a subject's be found.
    let instructors: Instructor[] | null = null;
    try {
      instructors = loadInstructors();
    } catch (error) {
      if (!(error instanceof ContentError)) throw error;
      problems.push(...error.problems);
    }
    const instructorsFile = displayPath(path.join(dir, "instructors.yaml"));

    // Likewise a class's level, once the levels load.
    let levels: Level[] | null = null;
    try {
      levels = loadLevelList();
    } catch (error) {
      if (!(error instanceof ContentError)) throw error;
      problems.push(...error.problems);
    }
    const levelsFile = displayPath(path.join(dir, "levels.yaml"));

    const linked = subjects.flatMap(({ takeNext, ...subject }): Subject[] => {
      const file = displayPath(path.join(folder, `${subject.slug}.yaml`));
      const { found, problems: unknown } = findInstructors(
        subject.instructors,
        instructors ?? [],
        { classFile: file, instructorsFile },
      );
      if (instructors) problems.push(...unknown);

      const level = levels
        ? findLevel(subject.level, levels, { classFile: file, levelsFile })
        : null;
      if (level && "problem" in level) problems.push(level.problem);

      let next: SubjectLink | undefined;
      if (takeNext === subject.slug) {
        problems.push({
          file,
          field: "takeNext",
          message: "names this subject itself; suggest a different one",
        });
      } else if (takeNext !== undefined && !slugs.includes(takeNext)) {
        problems.push({
          file,
          field: "takeNext",
          message: `names "${takeNext}", but there is no such subject. Use one from the "subjects" list in ${list}: ${orList(slugs.filter((slug) => slug !== subject.slug))}`,
        });
      } else {
        const suggested = subjects.find(({ slug }) => slug === takeNext);
        next = suggested && linkTo(suggested);
      }

      // Without its level the subject can't be shown; the problem is reported.
      if (!level || "problem" in level) return [];
      return [
        {
          ...subject,
          level: level.level,
          instructors: found,
          ...(next && { takeNext: next }),
        },
      ];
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
    aboutPage: (): AboutPage => load("about.yaml", aboutPageSchema),
    instructors: loadInstructors,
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
    /** The levels, numbered in order, and the words around them. */
    levels: (): Levels => {
      const file = load("levels.yaml", levelsSchema);
      return { ...file, levels: numbered(file.levels) };
    },
    /** Every question and answer, grouped by topic, and the words around them. */
    questions: (): Questions =>
      load("questions.yaml", questionsSchema({ subjects: subjectNames() })),
    /**
     * The notice as posted in its file, whatever its date, or null when the
     * file has none. `noticeShowing` says whether it shows at a moment.
     */
    postedNotice: (): Notice | null => load("notice.yaml", noticeSchema),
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

    /** The featured questions, for the home page, in the order of the questions file. */
    featuredQuestions(): Question[] {
      return allQuestions().filter(({ featured }) => featured);
    },

    /**
     * The classes that count toward a level, by its number, in the subjects'
     * order. A class whose level is still a placeholder counts toward none.
     */
    classesToward(number: number): SubjectLink[] {
      return loadSubjects()
        .filter(({ level }) => "number" in level && level.number === number)
        .map(linkTo);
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

/** A subject as another page links to it: its name and one line. */
function linkTo({ slug, name, summary }: SubjectLink): SubjectLink {
  return { slug, name, summary };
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
