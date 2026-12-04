import { existsSync, readFileSync } from "node:fs";
import { isMap, isScalar, isSeq, parseDocument, YAMLError } from "yaml";

import { ContentError, fileError, type ContentProblem } from "./errors.ts";
import { isPlaceholder } from "./placeholders.ts";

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
  const document = parseDocument(text, { prettyErrors: true });
  const [error] = document.errors;
  if (error) {
    // YAML can't read `- [PRICE] per person`: it takes the placeholder for a
    // list, then finds more on the line.
    const line = text.split("\n")[(error.linePos?.[0].line ?? 0) - 1] ?? "";
    const startsWithPlaceholder = /^\s*(?:-\s+|[^\s:#][^:#]*:\s+)\[[A-Z0-9]/.test(line);
    throw couldNotRead(
      shown,
      error,
      startsWithPlaceholder
        ? 'A line that starts with a placeholder must be in quotes, like "[PRICE] per person"'
        : undefined,
    );
  }
  const problems = unquotedPlaceholders(document.contents, text).map(
    ({ field, placeholder }): ContentProblem => ({
      file: shown,
      field,
      message: `has ${placeholder} without quotes. Put it in quotes, like "${placeholder}", or it can't be read as a placeholder`,
    }),
  );
  if (problems.length > 0) throw new ContentError(problems);
  try {
    return document.toJS();
  } catch (error) {
    // Such as `*name` with no `&name` before it to repeat.
    throw couldNotRead(shown, error);
  }
}

/**
 * Placeholders written without quotes. YAML reads `[SUNSCREEN]` that way as a
 * list holding SUNSCREEN, so it would show without its brackets or its
 * highlight, and the placeholder list would miss it. Content never needs a
 * one-item list written in brackets, so one that reads as a placeholder is one.
 */
function unquotedPlaceholders(
  node: unknown,
  source: string,
  field: (string | number)[] = [],
): { field: string; placeholder: string }[] {
  if (isSeq(node)) {
    // One item: `[SUNSCREEN, HAT]` is two, so it is a list after all.
    const written =
      node.flow && node.range && node.items.length === 1
        ? source.slice(node.range[0], node.range[1]).trim()
        : "";
    // A number in brackets, such as a level's [2], is no placeholder: it is
    // read as a list, and the field's own check says to drop the brackets.
    if (isPlaceholder(written) && !/^\[\d+\]$/.test(written)) {
      return [{ field: field.join("."), placeholder: written }];
    }
    return node.items.flatMap((item, index) =>
      unquotedPlaceholders(item, source, [...field, index]),
    );
  }
  if (isMap(node)) {
    return node.items.flatMap(({ key, value }) =>
      unquotedPlaceholders(value, source, [
        ...field,
        String(isScalar(key) ? key.value : key),
      ]),
    );
  }
  return [];
}

function couldNotRead(shown: string, error: unknown, hint?: string) {
  const reason = error instanceof YAMLError ? error.message : String(error);
  const message = `could not be read (${reason.split("\n")[0]})`;
  return fileError(shown, hint ? `${message}. ${hint}` : message);
}
