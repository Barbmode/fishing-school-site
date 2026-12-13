// What the site with its switches flipped changes in its copy of the fixture
// content beyond the switches themselves, for the tests to expect (see
// tests/e2e/serve-switches-flipped.ts).

/**
 * The order of the subjects there, by their names in the "subjects" list:
 * Fishing moved first, so it leads "What we teach" in place of Running a
 * boat, which leads in the fixture content.
 */
export const reorderedSubjects = [
  "fishing",
  "running-a-boat",
  "conservation",
  "gear",
];

/** The level given a mark picture there. The others keep their numbers. */
export const levelWithMark = 1;
