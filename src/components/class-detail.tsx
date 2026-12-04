import type { ReactNode } from "react";

import { ContentText } from "@/components/content-text";

type ClassDetailProps = {
  /** The section's id, from which its heading's id is made. */
  id: string;
  heading: string;
  /** The lines from the subject's file. */
  items: readonly string[];
  /** More under the list, such as the level the class counts toward. */
  children?: ReactNode;
  className?: string;
};

/**
 * One section of a class page's details, such as "What to bring": a heading
 * over a list from the subject's file, and anything more under it. With no
 * lines and nothing more, the section is left out.
 */
export function ClassDetail({
  id,
  heading,
  items,
  children,
  className,
}: ClassDetailProps) {
  if (items.length === 0 && !children) return null;

  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={className}>
      <h2 id={`${id}-heading`} className="mb-stack text-heading font-bold">
        <ContentText value={heading} />
      </h2>
      {items.length > 0 && (
        <ul className="max-w-measure list-disc space-y-snug pl-gutter">
          {items.map((item, index) => (
            <li key={index}>
              <ContentText value={item} />
            </li>
          ))}
        </ul>
      )}
      {children}
    </section>
  );
}
