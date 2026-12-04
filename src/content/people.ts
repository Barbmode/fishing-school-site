import type { ContentProblem } from "./errors.ts";
import type { Credential, Instructor, OneOrSeveral } from "./schemas.ts";

/**
 * The words for this many instructors: the `one` form while there is one,
 * the `several` form once there are more.
 */
export function forHowMany(words: OneOrSeveral, count: number) {
  return count === 1 ? words.one : words.several;
}

/** Where a class's instructors are named, and where the instructors are, as the owner sees them. */
type InstructorFiles = { classFile: string; instructorsFile: string };

/**
 * The instructors a class's file names by id, in its order. An id no
 * instructor has is a problem naming the field, and listing the ids there
 * are, so the owner can see what was meant.
 */
export function findInstructors(
  ids: readonly string[],
  instructors: readonly Instructor[],
  { classFile, instructorsFile }: InstructorFiles,
): { found: Instructor[]; problems: ContentProblem[] } {
  const known = instructors.map(({ id }) => `"${id}"`).join(", ");
  const found: Instructor[] = [];
  const problems: ContentProblem[] = [];
  ids.forEach((id, index) => {
    const instructor = instructors.find((each) => each.id === id);
    if (instructor) {
      found.push(instructor);
    } else {
      problems.push({
        file: classFile,
        field: `instructors.${index}`,
        message: `is "${id}", but no instructor in ${instructorsFile} has that id. The ids there are ${known}`,
      });
    }
  });
  return { found, problems };
}

/**
 * The credentials the site may show. A confirmed one always shows. One not
 * confirmed yet shows only on a preview, for the owner to check, and never
 * on the live site.
 */
export function credentialsToShow(
  credentials: readonly Credential[],
  { preview }: { preview: boolean },
): Credential[] {
  return credentials.filter(({ confirmed }) => confirmed || preview);
}
