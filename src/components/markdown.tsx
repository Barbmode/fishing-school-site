import type { Heading, Nodes } from "mdast";
import Link from "next/link";
import type { ReactNode } from "react";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import type { MarkdownText } from "@/content";

type MarkdownProps = {
  text: MarkdownText;
  /**
   * The level of the text's own top headings, under the page's: 2 on a page
   * whose title is its h1.
   */
  headingLevel: 2 | 3;
};

/**
 * Long text from content, such as a fishing report, drawn from its Markdown:
 * paragraphs, headings, lists, quotes, bold and italic words and links. Any
 * placeholder in it is highlighted, as everywhere else. The content checks
 * let through only what this draws.
 */
export function Markdown({ text, headingLevel }: MarkdownProps) {
  const levels = headingLevels(text, headingLevel);
  return (
    <div className="flex max-w-measure flex-col gap-stack">
      {draw(text.children, levels)}
    </div>
  );
}

/**
 * The level of each heading on the page. The text's top headings, however
 * many #s they have, take the level given, and the rest follow down from
 * there without skipping one, so the page's headings stay in order.
 */
function headingLevels(text: MarkdownText, top: number) {
  const headings: Heading[] = [];
  (function collect(node: Nodes) {
    if (node.type === "heading") headings.push(node);
    else if ("children" in node) node.children.forEach(collect);
  })(text);

  const shallowest = Math.min(...headings.map(({ depth }) => depth));
  const levels = new Map<Heading, number>();
  let previous = top - 1;
  for (const heading of headings) {
    const level = Math.min(top + heading.depth - shallowest, previous + 1, 6);
    levels.set(heading, level);
    previous = level;
  }
  return levels;
}

function draw(nodes: readonly Nodes[], levels: Map<Heading, number>) {
  return nodes.map((node, index) => drawOne(node, index, levels));
}

function drawOne(
  node: Nodes,
  key: number,
  levels: Map<Heading, number>,
): ReactNode {
  switch (node.type) {
    case "paragraph":
      return <p key={key}>{draw(node.children, levels)}</p>;
    case "heading": {
      const level = levels.get(node) ?? 6;
      const Tag = `h${level}` as "h2";
      return (
        <Tag
          key={key}
          className={`font-bold ${level === 2 ? "mt-stack text-heading" : "text-lead"}`}
        >
          {draw(node.children, levels)}
        </Tag>
      );
    }
    case "text":
      return <ContentText key={key} value={node.value} />;
    case "emphasis":
      return <em key={key}>{draw(node.children, levels)}</em>;
    case "strong":
      return (
        <strong key={key} className="font-bold">
          {draw(node.children, levels)}
        </strong>
      );
    case "link":
      // A page on this site goes through Next.js's Link, so it opens at once.
      return node.url.startsWith("/") ? (
        <Link key={key} href={node.url} className={textLink}>
          {draw(node.children, levels)}
        </Link>
      ) : (
        <a key={key} href={node.url} className={textLink}>
          {draw(node.children, levels)}
        </a>
      );
    case "list":
      return node.ordered ? (
        <ol
          key={key}
          start={node.start ?? undefined}
          className="list-decimal space-y-snug pl-gutter"
        >
          {draw(node.children, levels)}
        </ol>
      ) : (
        <ul key={key} className="list-disc space-y-snug pl-gutter">
          {draw(node.children, levels)}
        </ul>
      );
    case "listItem":
      return (
        <li key={key} className="space-y-snug">
          {draw(node.children, levels)}
        </li>
      );
    case "blockquote":
      return (
        <blockquote
          key={key}
          className="flex flex-col gap-stack border-l-4 border-rule pl-gutter"
        >
          {draw(node.children, levels)}
        </blockquote>
      );
    case "break":
      return <br key={key} />;
    case "thematicBreak":
      return <hr key={key} className="border-rule" />;
    default:
      // Nothing else gets past the content checks.
      return null;
  }
}
