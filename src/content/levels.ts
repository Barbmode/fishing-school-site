import type { ContentProblem } from "./errors.ts";
import type { Level, Subject, Undecided } from "./schemas.ts";

/** Where a class names its level, and where the levels are, as the owner sees them. */
type LevelFiles = { classFile: string; levelsFile: string };

/**
 * The level a class's file names by number, or its placeholder while the
 * level is undecided. A number no level has is a problem naming the field
 * and listing the levels there are, so the owner can see what was meant.
 */
export function findLevel(
  reference: { number: number } | Undecided,
  levels: readonly Level[],
  { classFile, levelsFile }: LevelFiles,
): { found: Level | Undecided; problems: ContentProblem[] } {
  if ("placeholder" in reference) return { found: reference, problems: [] };
  const level = levels.find(({ number }) => number === reference.number);
  if (level) return { found: level, problems: [] };
  const known = levels.map(({ number }) => number).join(", ");
  return {
    found: { placeholder: String(reference.number) },
    problems: [
      {
        file: classFile,
        field: "level",
        message: `is ${reference.number}, but ${levelsFile} has no level ${reference.number}. Its levels are ${known}`,
      },
    ],
  };
}

/** A class that counts toward a level, as the levels page lists it. */
export type ClassTowardLevel = Pick<Subject, "slug" | "name">;

/** Each level, in order, with the classes that count toward it, in the subjects' order. */
export function levelsWithClasses(
  levels: readonly Level[],
  subjects: readonly Subject[],
): (Level & { classes: ClassTowardLevel[] })[] {
  return levels.map((level) => ({
    ...level,
    classes: subjects
      .filter(
        (subject) =>
          !("placeholder" in subject.level) &&
          subject.level.number === level.number,
      )
      .map(({ slug, name }) => ({ slug, name })),
  }));
}
