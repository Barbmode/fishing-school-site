import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import {
  ContentError,
  displayPath,
  problemsFromIssues,
  type ContentProblem,
} from "./errors.ts";
import { readMarkdown } from "./files.ts";
import { isEmpty, readMarkdownText, type MarkdownText } from "./markdown.ts";
import { policySchema } from "./schemas.ts";

/**
 * The policies on the policies page, in its order: the waiver, privacy and
 * photo consent. Each is one Markdown file in content/policies, named for its
 * id (`waiver.md`), and its own section of the page, at `/policies#<id>`.
 */
export const policyIds = ["waiver", "privacy", "photo-consent"] as const;
export type PolicyId = (typeof policyIds)[number];

/** One policy: its title, which heads its section, and its text. */
export type Policy = {
  id: PolicyId;
  title: string;
  body: MarkdownText;
};

/**
 * Every policy, in the page's order. Each must have its file, and a file in
 * the folder that is no policy fails, so nothing is left off the page
 * without anyone knowing.
 */
export function readPolicies(
  folder: string,
  { wordsFile }: { wordsFile: string },
): Policy[] {
  const problems: ContentProblem[] = [];
  const files = policyIds.map((id) => `${id}.md`);

  const others = existsSync(folder)
    ? readdirSync(folder).filter(
        (name) => !name.startsWith(".") && !files.includes(name),
      )
    : [];
  for (const name of others) {
    problems.push({
      file: displayPath(path.join(folder, name)),
      message: `is not one of the policies, so it would not show on the site. The policies page shows ${files.join(", ")}`,
    });
  }

  const policies = policyIds.flatMap((id): Policy[] => {
    const file = path.join(folder, `${id}.md`);
    const policy = readPolicy(id, file, displayPath(file), wordsFile);
    problems.push(...policy.problems);
    return policy.found ? [policy.found] : [];
  });

  if (problems.length > 0) throw new ContentError(problems);
  return policies;
}

function readPolicy(
  id: PolicyId,
  file: string,
  shown: string,
  wordsFile: string,
): { found: Policy | null; problems: ContentProblem[] } {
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
          message: `must start with its title between two "---" lines, like the example in ${wordsFile}`,
        },
      ],
    };
  }

  const problems: ContentProblem[] = [];
  const result = policySchema.safeParse(frontMatter, { reportInput: true });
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
      message: `is empty. Write the policy below the second "---" line, or a placeholder such as [${id.replaceAll("-", " ").toUpperCase()} WORDING] until it is ready`,
    });
  }

  if (!result.success || problems.length > 0) return { found: null, problems };
  return { found: { id, ...result.data, body: text.tree }, problems: [] };
}
