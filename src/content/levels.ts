import { orList, type ContentProblem } from "./errors.ts";
import type { Level, Subject } from "./schemas.ts";

/** A class's level as its file names it: a level's number, or a placeholder. */
export type LevelReference = { number: number } | { placeholder: string };

/** The levels, numbered in their file's order: the first is level 1. */
export function numbered(levels: readonly Omit<Level, "number">[]): Level[] {
  return levels.map((level, index) => ({ number: index + 1, ...level }));
}

/** Where a class names its level, and where the levels are, as the owner sees them. */
type LevelFiles = { classFile: string; levelsFile: string };

/**
 * The level a class's file names, or the placeholder it has while that is
 * undecided. A number no level has is a problem naming the field and the
 * numbers there are.
 */
export function findLevel(
  reference: LevelReference,
  levels: readonly Level[],
  { classFile, levelsFile }: LevelFiles,
): { level: Subject["level"] } | { problem: ContentProblem } {
  if ("placeholder" in reference) return { level: reference };
  const level = levels.find(({ number }) => number === reference.number);
  if (level) return { level };
  const count = `${levels.length} ${levels.length === 1 ? "level" : "levels"}`;
  const numbers = orList(levels.map(({ number }) => String(number)));
  return {
    problem: {
      file: classFile,
      field: "level",
      message: `is ${reference.number}, but ${levelsFile} has ${count}. It must be ${numbers}, or a placeholder such as [LEVEL]`,
    },
  };
}
