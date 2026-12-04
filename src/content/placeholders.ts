/**
 * A placeholder is an undecided fact written in content in square brackets
 * and capital letters, such as `[PHONE]`, `[LOCATION 1]` or `[TIME: TBC]`.
 * Lower-case words in brackets are left alone, so ordinary text and Markdown
 * links are never mistaken for placeholders.
 */
const placeholderSource = String.raw`\[[A-Z0-9][A-Z0-9 &',./:?()-]*\]`;

/** Whether the whole of a value is one placeholder. */
export function isPlaceholder(value: string) {
  return new RegExp(`^${placeholderSource}$`).test(value);
}

export type TextPart = { text: string; placeholder: boolean };

/** Splits text into plain parts and placeholders, in order, so placeholders can be highlighted. */
export function splitPlaceholders(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const match of text.matchAll(new RegExp(placeholderSource, "g"))) {
    if (match.index > last) {
      parts.push({ text: text.slice(last, match.index), placeholder: false });
    }
    parts.push({ text: match[0], placeholder: true });
    last = match.index + match[0].length;
  }
  if (last < text.length) {
    parts.push({ text: text.slice(last), placeholder: false });
  }
  return parts;
}
