import type { ContentProblem } from "./errors.ts";
import type { Location, Undecided } from "./schemas.ts";

/** Where a class names its place, and where the places are, as the owner sees them. */
type PlaceFiles = { classFile: string; locationsFile: string };

/**
 * The place a class's file names by id, or its placeholder while the place
 * is undecided. An id no place has is a problem naming the field and
 * listing the ids there are, so the owner can see what was meant.
 */
export function findLocation(
  reference: { id: string } | Undecided,
  locations: readonly Location[],
  { classFile, locationsFile }: PlaceFiles,
): { found: Location | Undecided; problems: ContentProblem[] } {
  if ("placeholder" in reference) return { found: reference, problems: [] };
  const location = locations.find(({ id }) => id === reference.id);
  if (location) return { found: location, problems: [] };
  const known = locations.map(({ id }) => `"${id}"`).join(", ");
  return {
    found: { placeholder: reference.id },
    problems: [
      {
        file: classFile,
        field: "location",
        message: `is "${reference.id}", but no place in ${locationsFile} has that id. The ids there are ${known}`,
      },
    ],
  };
}
