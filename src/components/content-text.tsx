import { splitPlaceholders } from "@/content";

/**
 * Text from content. Any bracketed placeholder in it, such as `[PRICE]`, is
 * highlighted so nobody mistakes it for a real fact.
 */
export function ContentText({ value }: { value: string }) {
  return splitPlaceholders(value).map((part, index) =>
    part.placeholder ? (
      <mark
        key={index}
        className="rounded-mark bg-placeholder px-tight text-ink"
      >
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
}
