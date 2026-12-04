/**
 * A placeholder is an undecided fact written in content in square brackets
 * and capital letters, such as `[PHONE]`, `[LOCATION 1]` or `[TIME: TBC]`.
 * Lower-case words in brackets are left alone, so ordinary text and Markdown
 * links are never mistaken for placeholders. So is a number in brackets,
 * such as `[2]`, which names no fact: in a field that needs a number, such as
 * a level, it would otherwise pass for one undecided.
 */
const placeholderSource = String.raw`\[(?=[0-9 &',./:?()-]*[A-Z])[A-Z0-9][A-Z0-9 &',./:?()-]*\]`;

/** Whether the whole of a value is one placeholder. */
export function isPlaceholder(value: string) {
  return new RegExp(`^${placeholderSource}$`).test(value);
}

/** A placeholder left in a content file. */
export type FoundPlaceholder = {
  /** The file, relative to the project folder. */
  file: string;
  /**
   * The field, with nested fields joined by dots, e.g. `versions.0.signUpUrl`.
   * A Markdown file's text is `body`. Empty when the placeholder is the whole file.
   */
  field: string;
  /** The placeholder itself, such as `[PRICE]`. */
  placeholder: string;
};

/**
 * Every placeholder in a value read from a content file, in order, with the
 * field it is in. Only text is searched, so a number or a switch is never
 * mistaken for one.
 */
export function placeholdersIn(
  value: unknown,
  field: string[] = [],
): Omit<FoundPlaceholder, "file">[] {
  if (typeof value === "string") {
    return [...value.matchAll(new RegExp(placeholderSource, "g"))].map(
      ([placeholder]) => ({ field: field.join("."), placeholder }),
    );
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([key, inner]) =>
      placeholdersIn(inner, [...field, key]),
    );
  }
  return [];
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

/**
 * The placeholder list as the owner reads it: each placeholder's file, field
 * and placeholder, one per line, then how many there are.
 */
export function placeholderList(found: readonly FoundPlaceholder[]) {
  if (found.length === 0) return "No placeholders left in the content.";
  return [
    "Placeholders left in the content:",
    ...found.map(
      ({ file, field, placeholder }) =>
        `  ${file}${field ? `: "${field}"` : ""} has ${placeholder}`,
    ),
    `${found.length} ${found.length === 1 ? "placeholder" : "placeholders"} in all.`,
  ].join("\n");
}
