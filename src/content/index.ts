import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse, YAMLError } from "yaml";
import type { z } from "zod";

import { ContentError, displayPath, problemsFromIssues } from "./errors.ts";
import {
  homePageSchema,
  siteSettingsSchema,
  type HomePage,
  type SchemaContext,
  type SiteSettings,
} from "./schemas.ts";

export { ContentError, type ContentProblem } from "./errors.ts";
export { splitPlaceholders, type TextPart } from "./placeholders.ts";
export type { HomePage, Photo, SiteSettings } from "./schemas.ts";

export type ContentOptions = {
  /** The content folder. */
  dir: string;
  /** The folder photos are served from. */
  publicDir: string;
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
    publicDir: path.join(/* turbopackIgnore: true */ process.cwd(), "public"),
  };
}

export type Content = ReturnType<typeof createContent>;

/** Reads, validates and returns the site's content from one content folder. */
export function createContent({ dir, publicDir }: ContentOptions) {
  const context: SchemaContext = {
    photoExists: (src) => existsSync(path.join(publicDir, src)),
  };

  function load<T extends z.ZodType>(name: string, schema: T): z.output<T> {
    const file = path.join(dir, name);
    const shown = displayPath(file);
    const result = schema.safeParse(readYaml(file, shown));
    if (!result.success) {
      throw new ContentError(problemsFromIssues(shown, result.error.issues));
    }
    return result.data;
  }

  const content = {
    siteSettings: (): SiteSettings => load("site.yaml", siteSettingsSchema),
    homePage: (): HomePage => load("home.yaml", homePageSchema(context)),

    /** Loads every content file and throws one ContentError listing every problem found. */
    validate(): void {
      const loaders = [content.siteSettings, content.homePage];
      const problems = loaders.flatMap((loadOne) => {
        try {
          loadOne();
          return [];
        } catch (error) {
          if (error instanceof ContentError) return error.problems;
          throw error;
        }
      });
      if (problems.length > 0) throw new ContentError(problems);
    },
  };
  return content;
}

function readYaml(file: string, shown: string): unknown {
  if (!existsSync(file)) {
    throw new ContentError([
      { file: shown, field: "", message: "this file is missing" },
    ]);
  }
  try {
    return parse(readFileSync(file, "utf8"), { prettyErrors: true });
  } catch (error) {
    const reason = error instanceof YAMLError ? error.message : String(error);
    throw new ContentError([
      {
        file: shown,
        field: "",
        message: `could not be read (${reason.split("\n")[0]})`,
      },
    ]);
  }
}

/**
 * The site's content. Pages and components get content only through this
 * object; they never read content files themselves.
 */
export const content: Content = createContent(contentOptionsFrom(process.env));
