import type { ReactNode } from "react";

import { splitPlaceholders } from "@/content";

/**
 * Text from content. Any bracketed placeholder in it, such as `[PRICE]`, is
 * highlighted so nobody mistakes it for a real fact.
 */
export function ContentText({ value }: { value: string }) {
  return splitPlaceholders(value).map((part, index) =>
    part.placeholder ? (
      <PlaceholderMark key={index}>{part.text}</PlaceholderMark>
    ) : (
      part.text
    ),
  );
}

/** The highlight on anything that is not a real fact yet, such as a placeholder. */
export function PlaceholderMark({ children }: { children: ReactNode }) {
  return (
    <mark className="rounded-mark bg-placeholder px-tight text-ink">
      {children}
    </mark>
  );
}
