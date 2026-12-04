import path from "node:path";
import type { z } from "zod";

/** One thing wrong with one content file. */
export type ContentProblem = {
  /** The file, relative to the project folder. */
  file: string;
  /** The field, with nested fields joined by dots, e.g. `hero.aspectRatio`. Absent when the problem is with the whole file. */
  field?: string;
  message: string;
};

/** Thrown when content is missing or wrong. Its message lists every problem, one per line. */
export class ContentError extends Error {
  readonly problems: ContentProblem[];

  constructor(problems: ContentProblem[]) {
    super(
      [
        "The content has problems that must be fixed:",
        ...problems.map(describe),
      ].join("\n"),
    );
    this.name = "ContentError";
    this.problems = problems;
  }
}

/** A ContentError for a problem with a whole file, such as it being missing. */
export function fileError(file: string, message: string) {
  return new ContentError([{ file, message }]);
}

/** One problem as the owner reads it, on one line. */
export function describe({ file, field, message }: ContentProblem) {
  return field ? `  ${file}: "${field}" ${message}.` : `  ${file}: ${message}.`;
}

/** Choices as a message lists them: "fishing, running-a-boat or gear". */
export function orList(words: readonly string[]) {
  return words.length < 2
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} or ${words.at(-1)}`;
}

/** The path to show the owner: relative to the project folder when inside it. */
export function displayPath(file: string) {
  const relative = path.relative(process.cwd(), file);
  return relative.startsWith("..") ? file : relative;
}

/**
 * Turns schema validation issues into problems the owner can act on. The
 * issues must carry their input (parse with `reportInput: true`), so a
 * missing field can be told apart from one with the wrong kind of value.
 */
export function problemsFromIssues(file: string, issues: z.core.$ZodIssue[]) {
  return issues.flatMap((issue): ContentProblem[] => {
    const field = issue.path.join(".");
    if (issue.code === "unrecognized_keys") {
      return issue.keys.map((key) => ({
        file,
        field: field ? `${field}.${key}` : key,
        message: "is not a field this file can have (check the spelling)",
      }));
    }
    if (issue.code === "invalid_type") {
      return [{ file, field, message: wrongKind(issue.expected, issue.input) }];
    }
    // A field that must be one of a few words, such as an audience, with no word at all.
    if (issue.code === "invalid_value" && issue.input == null) {
      return [{ file, field, message: wrongKind("", issue.input) }];
    }
    return [{ file, field, message: issue.message }];
  });
}

function wrongKind(expected: string, input: unknown) {
  if (input === undefined) return "is missing";
  if (input === null) return "is empty";
  const kinds: Record<string, string> = {
    string: "text",
    object: "a group of fields",
    boolean: "true or false",
    number: "a number",
    array: "a list, each item on a line starting with \"- \"",
  };
  return `must be ${kinds[expected] ?? expected}`;
}
