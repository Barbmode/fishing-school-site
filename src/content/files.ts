import { existsSync, readFileSync } from "node:fs";
import { parse, YAMLError } from "yaml";

import { fileError } from "./errors.ts";

/** Reads a YAML content file. `shown` is the file as the owner sees it in messages. */
export function readYaml(file: string, shown: string): unknown {
  return parseYaml(readText(file, shown), shown);
}

/**
 * A Markdown file's front matter (the YAML between `---` lines at its top)
 * and its text, which is the rest of the file. With no front matter, the
 * whole file is its text.
 */
export function readMarkdown(file: string, shown: string) {
  // Some editors start a file with a byte order mark, which hides the `---`.
  const source = readText(file, shown).replace(/^\uFEFF/, "");
  const match = /^---\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n|$)/.exec(source);
  return match
    ? {
        frontMatter: parseYaml(match[1] ?? "", shown),
        body: source.slice(match[0].length),
      }
    : { frontMatter: undefined, body: source };
}

function readText(file: string, shown: string) {
  if (!existsSync(file)) {
    throw fileError(shown, "this file is missing");
  }
  try {
    return readFileSync(file, "utf8");
  } catch (error) {
    // Such as a folder with the file's name, or a file nobody may read.
    throw couldNotRead(shown, error);
  }
}

function parseYaml(text: string, shown: string): unknown {
  try {
    return parse(text, { prettyErrors: true });
  } catch (error) {
    throw couldNotRead(shown, error);
  }
}

function couldNotRead(shown: string, error: unknown) {
  const reason = error instanceof YAMLError ? error.message : String(error);
  return fileError(shown, `could not be read (${reason.split("\n")[0]})`);
}
