import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import type { z } from "zod";

import { schoolDate } from "./dates.ts";
import {
  ContentError,
  describe,
  displayPath,
  fileError,
  problemsFromIssues,
  type ContentProblem,
} from "./errors.ts";
import { readMarkdown, readYaml } from "./files.ts";
import { credentialsToShow, findInstructors } from "./people.ts";
import {
  placeholderList,
  placeholdersIn,
  type FoundPlaceholder,
} from "./placeholders.ts";
import { isPreviewBuild } from "./previews.ts";
import {
  aboutPageSchema,
  classPageSchema,
  classesPageSchema,
  credentialsSchema,
  homePageSchema,
  instructorsSchema,
  notFoundPageSchema,
  noticeSchema,
  siteSettingsSchema,
  subjectListSchema,
  subjectSchema,
  type AboutPage,
  type ClassPage,
  type ClassesPage,
  type ClassesView,
  type Credentials,
  type HomePage,
  type Instructor,
  type NotFoundPage,
  type Notice,
  type SchemaContext,
  type SiteSettings,
  type Subject,
} from "./schemas.ts";

export { schoolDate, startOfNextSchoolDay } from "./dates.ts";
export { ContentError, type ContentProblem } from "./errors.ts";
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
  type Audience,
  type ClassPage,
  type ClassesPage,
  type ClassesView,
  type ClassVersion,
  type Credential,
  type Credentials,
  type HomePage,
  type Instructor,
  type NotFoundPage,
  type OneOrSeveral,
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
  /**
   * Whether the site is a preview, where credentials that are not confirmed
   * yet show, highlighted, for the owner to check. The live site never shows
   * them. See previews.ts.
   */
  preview: boolean;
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
    preview: isPreviewBuild(env.BUILD_CONTEXT),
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
export function createContent({ dir, publicDir, preview }: ContentOptions) {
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

  /**
   * Every subject, in the order the classes list gives them. The list and the
   * files in the subjects folder must match, so no subject is lost. Each
   * subject comes with the instructors its file names.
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
    const withInstructors = subjects.map((subject) => {
      const { found, problems: unknown } = findInstructors(
        subject.instructors,
        instructors ?? [],
        {
          classFile: displayPath(path.join(folder, `${subject.slug}.yaml`)),
          instructorsFile,
        },
      );
      if (instructors) problems.push(...unknown);
      return { ...subject, instructors: found };
    });

    if (problems.length > 0) throw new ContentError(problems);
    return withInstructors;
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
     * The credentials to show, in content order: every confirmed one, and on
     * a preview also those not confirmed yet, which show highlighted. The
     * live site never gets one that is not confirmed.
     */
    credentials: (): Credentials => {
      const { credentials, ...words } = load(
        "credentials.yaml",
        credentialsSchema,
      );
      return {
        ...words,
        credentials: credentialsToShow(credentials, { preview }),
      };
    },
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

  /** Loads every content file and throws one ContentError listing every problem found. */
  function validate(): void {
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

    /**
     * The notice, if one is showing at a moment: from when it is posted to
     * the end of its "showUntil" day on Tampa Bay. Otherwise null.
     */
    notice(moment: Date): Notice | null {
      const notice = noticeFile();
      return notice && schoolDate(moment) <= notice.showUntil ? notice : null;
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

function describeKey({ file, field, message }: ContentProblem) {
  return JSON.stringify([file, field, message]);
}

/**
 * The site's content. Pages and components get content only through this
 * object; they never read content files themselves.
 */
export const content: Content = createContent(
  contentOptionsFrom({
    ...process.env,
    // Written out in full so the build puts its own value here (see
    // next.config.ts). A page the live server builds again on its own then
    // shows the same credentials as the build did, whatever its environment.
    BUILD_CONTEXT: process.env.BUILD_CONTEXT,
  }),
);
