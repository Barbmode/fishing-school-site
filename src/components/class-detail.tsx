import { ContentText } from "@/components/content-text";

type ClassDetailProps = {
  /** The section's id, from which its heading's id is made. */
  id: string;
  heading: string;
  /** The lines from the subject's file. With none, the section is left out. */
  items: readonly string[];
  className?: string;
};

/**
 * One section of a class page's details, such as "What to bring": a heading
 * over a list from the subject's file. A subject with nothing in the list
 * has no such section.
 */
export function ClassDetail({
  id,
  heading,
  items,
  className,
}: ClassDetailProps) {
  if (items.length === 0) return null;

  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={className}>
      <h2 id={`${id}-heading`} className="mb-stack text-heading font-heavy">
        <ContentText value={heading} />
      </h2>
      <ul className="max-w-measure list-disc space-y-snug pl-gutter">
        {items.map((item, index) => (
          <li key={index}>
            <ContentText value={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
