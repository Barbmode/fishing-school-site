import type { Nodes, Root } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";
import type { z } from "zod";

import {
  ContentError,
  problemsFromIssues,
  type ContentProblem,
} from "./errors.ts";
import { readMarkdown } from "./files.ts";

/**
 * Long text in content, such as a fishing report, is written in Markdown:
 * paragraphs, headings, lists, bold and italic text, quotes and links. It is
 * read into a tree that the site's own Markdown component draws, so nothing
 * in the text can change the page's layout or run on it. Placeholders such
 * as [PRICE] stay as text and are highlighted like anywhere else.
 */
export type MarkdownText = Root;

/** The kinds of Markdown the site draws. Anything else fails the build. */
const shown = new Set<Nodes["type"]>([
  "root",
  "paragraph",
  "heading",
  "text",
  "emphasis",
  "strong",
  "link",
  "list",
  "listItem",
  "blockquote",
  "break",
  "thematicBreak",
]);

/** Where a link may go: a web address, an email, a phone number, or a page on this site. */
const linkTarget = /^(https:\/\/\S+|mailto:\S+|tel:\S+|\/\S*|#\S+)$/;

/** Where the text is, as the owner sees it, for messages. */
type Where = {
  file: string;
  field: string;
  /** The file's line the text starts on, so messages give the file's own line numbers. */
  firstLine: number;
};

/**
 * Reads Markdown text into a tree for the site to draw. Something the site
 * doesn't draw, such as HTML or a picture, is a problem naming the line it
 * is on, so nothing in the text is left out without anyone knowing.
 */
export function readMarkdownText(
  text: string,
  { file, field, firstLine }: Where,
): { tree: MarkdownText; problems: ContentProblem[] } {
  const tree = fromMarkdown(text);
  const problems: ContentProblem[] = [];

  function visit(node: Nodes) {
    const line = firstLine + (node.position?.start.line ?? 1) - 1;
    if (!shown.has(node.type)) {
      problems.push({ file, field, message: `${notShown(node)} on line ${line}` });
      return;
    }
    if (node.type === "link" && !linkTarget.test(node.url)) {
      problems.push({
        file,
        field,
        message: `has a link to "${node.url}" on line ${line}. A link must go to a web address starting with "https://", an email address starting with "mailto:", a phone number starting with "tel:", or a page on this site starting with "/"`,
      });
    }
    if ("children" in node) node.children.forEach(visit);
  }
  visit(tree);

  return { tree, problems };
}

/** What a piece of Markdown the site doesn't draw is, and what to do instead. */
function notShown(node: Nodes) {
  switch (node.type) {
    case "html":
      return `has HTML in it ("${node.value.split("\n")[0]}"), which the site doesn't show. Write it as plain text instead`;
    case "image":
    case "imageReference":
      return "has a picture in it, which the site doesn't show in text. Take it out; a page's photo is set separately";
    case "code":
    case "inlineCode":
      return "has text set out as code (indented by four spaces, or between ` marks), which the site doesn't show. Take out the indent or the ` marks";
    case "definition":
    case "linkReference":
      return 'has a link written as a reference, which the site doesn\'t show. Write links like [the words](https://example.com) instead';
    default:
      return `has something in it the site doesn't show (${node.type})`;
  }
}

/** Whether Markdown text has nothing in it to show. */
export function isEmpty(tree: MarkdownText) {
  return toString(tree).trim() === "";
}

/**
 * The first lines of Markdown text, as plain text: its first paragraph, or
 * its first part of any kind if it has no paragraph. Used where a page shows
 * the start of a longer text, such as a fishing report in a list.
 */
export function firstLines(tree: MarkdownText) {
  const first =
    tree.children.find(({ type }) => type === "paragraph") ?? tree.children[0];
  return first ? toString(first).replace(/\s+/g, " ").trim() : "";
}

/**
 * A Markdown content file with front matter, such as a fishing report or a
 * policy: its front matter, checked by `schema`, and its text, read for the
 * site to draw. Null, with every problem found, when the file is missing,
 * has no front matter, or its front matter or text is wrong or empty. The
 * two messages say what to do about the last two, for this kind of file.
 */
export function readMarkdownFile<Schema extends z.ZodType>(
  file: string,
  shown: string,
  {
    schema,
    noFrontMatter,
    noText,
  }: { schema: Schema; noFrontMatter: string; noText: string },
): {
  found: { frontMatter: z.output<Schema>; text: MarkdownText } | null;
  problems: ContentProblem[];
} {
  let read;
  try {
    read = readMarkdown(file, shown);
  } catch (error) {
    if (!(error instanceof ContentError)) throw error;
    return { found: null, problems: error.problems };
  }
  const { frontMatter, body, bodyLine } = read;

  if (frontMatter === undefined) {
    return { found: null, problems: [{ file: shown, message: noFrontMatter }] };
  }

  const problems: ContentProblem[] = [];
  const result = schema.safeParse(frontMatter, { reportInput: true });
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
    problems.push({ file: shown, field: "body", message: noText });
  }

  if (!result.success || problems.length > 0) return { found: null, problems };
  return { found: { frontMatter: result.data, text: text.tree }, problems: [] };
}
