import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse, YAMLError } from "yaml";
import type { z } from "zod";

import { schoolDate } from "./dates.ts";
import {
  ContentError,
  displayPath,
  fileError,
  problemsFromIssues,
  type ContentProblem,
} from "./errors.ts";
import {
  classPageSchema,
  classesPageSchema,
  homePageSchema,
  notFoundPageSchema,
  noticeSchema,
  siteSettingsSchema,
  subjectListSchema,
  subjectSchema,
  type ClassPage,
  type ClassesPage,
  type ClassesView,
  type HomePage,
  type NotFoundPage,
  type Notice,
  type SchemaContext,
  type SiteSettings,
  type Subject,
} from "./schemas.ts";

export { schoolDate, startOfNextSchoolDay } from "./dates.ts";
export { ContentError, type ContentProblem } from "./errors.ts";
export { lowestStartingPrice } from "./prices.ts";
export {
  isPlaceholder,
  splitPlaceholders,
  type TextPart,
} from "./placeholders.ts";
export {
  audiences,
  classesViews,
  type Audience,
  type ClassPage,
  type ClassesPage,
  type ClassesView,
  type ClassVersion,
  type HomePage,
  type NotFoundPage,
  type Notice,
  type Photo,
  type SiteSettings,
  type StartingPrice,
  type Subject,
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

/**
 * Where the content lives. `CONTENT_DIR` points the site at another content
 * folder, such as the test fixtures; paths are relative to the project folder.
 */
export function contentOptionsFrom(
  env: Readonly<Record<string, string | undefined>>,
): ContentOptions {
  return {
    // The override is only for tests, so it is kept out of the server bundle.
    dir: env.CONTENT_DIR
      ? path.resolve(/* turbopackIgnore: true */ env.CONTENT_DIR)
      : path.join(process.cwd(), "content"),
    // Only checked for photo files, which are served from here, not bundled.
    publicDir: isLiveServer(env)
      ? null
      : path.join(/* turbopackIgnore: true */ process.cwd(), "public"),
  };
}

/**
 * Whether this is the live site's server, rebuilding a page on its own (as
 * it does when a new day starts, for the notice). The host serves photos
 * separately, so the server can't see them; they were checked by the build.
 * `next build` also runs in production mode, but says it is building.
 */
function isLiveServer(env: Readonly<Record<string, string | undefined>>) {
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
   * Every subject, in the order the classes list gives them. The list and the
   * files in the subjects folder must match, so no subject is lost.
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

    if (problems.length > 0) throw new ContentError(problems);
    return subjects;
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
  };

  /** The notice in its file, whatever its date. */
  const noticeFile = () => load("notice.yaml", noticeSchema);

  return {
    ...loaders,

    /** The subject with this slug, for its page, or undefined if there is none. */
    subject(slug: string): Subject | undefined {
      return loadSubjects().find((subject) => subject.slug === slug);
    },

    /**
     * The notice, if one is showing at a moment: from when it is posted to
     * the end of its "showUntil" day on Tampa Bay. Otherwise null.
     */
    notice(moment: Date): Notice | null {
      const notice = noticeFile();
      return notice && schoolDate(moment) <= notice.showUntil ? notice : null;
    },

    /** Loads every content file and throws one ContentError listing every problem found. */
    validate(): void {
      const checks = [...Object.values(loaders), noticeFile];
      const problems = checks.flatMap((loadOne) => {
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
    },
  };
}

function describeKey({ file, field, message }: ContentProblem) {
  return JSON.stringify([file, field, message]);
}

function readYaml(file: string, shown: string): unknown {
  if (!existsSync(file)) {
    throw fileError(shown, "this file is missing");
  }
  try {
    return parse(readFileSync(file, "utf8"), { prettyErrors: true });
  } catch (error) {
    const reason = error instanceof YAMLError ? error.message : String(error);
    throw fileError(shown, `could not be read (${reason.split("\n")[0]})`);
  }
}

/**
 * The site's content. Pages and components get content only through this
 * object; they never read content files themselves.
 */
export const content: Content = createContent(contentOptionsFrom(process.env));
