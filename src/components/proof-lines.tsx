import { ContentText } from "@/components/content-text";
import { content } from "@/content";

/**
 * The proof lines, one under another: plain sentences a parent can check,
 * such as years teaching on Tampa Bay or a captain's license. Each is its
 * words alone, with no badge, icon or logo, so the site claims nothing a
 * parent can't read. Shown under "Who's teaching" on the home page and under
 * the story on About us, from the one list in content. With none, nothing at
 * all is drawn: no heading, no empty list and no space for one.
 */
export function ProofLines() {
  const lines = content.proofLines();
  if (lines.length === 0) return null;

  return (
    <ul className="flex list-disc flex-col gap-tight pl-gutter">
      {lines.map((line, index) => (
        <li key={index}>
          <ContentText value={line} />
        </li>
      ))}
    </ul>
  );
}
