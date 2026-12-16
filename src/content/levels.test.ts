import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  contentWith,
  subjectFile,
  validFiles,
  validLevels,
} from "./test-content.ts";

/** Valid content with one change: these files instead. */
function withFiles(files: Readonly<Record<string, string>>) {
  return contentWith({ ...validFiles, ...files });
}

/** A gear subject file whose `level` line says this instead. */
function gearWithLevel(level: string | null) {
  const file = subjectFile("Gear", ["adults"]);
  return level === null
    ? file.replace(/^level:.*\n/m, "")
    : file.replace(/^level:.*$/m, `level: ${level}`);
}

describe("levels", () => {
  test("load in order, each with its number, name and what a student can do after it, and the classes that count toward it", () => {
    const content = withFiles({
      "content/subjects/running-a-boat.yaml": subjectFile("Running a boat", [
        "adults",
      ]).replace("level: 1", "level: 2"),
    });

    assert.deepEqual(content.levels(), [
      {
        number: 1,
        name: "Deckhand",
        canDoAfter: "Cast, tie a knot and land a fish.",
        howToEarn: "Finish any class.",
        classes: [
          { slug: "fishing", name: "Fishing" },
          { slug: "gear", name: "Gear" },
        ],
      },
      {
        number: 2,
        name: "First mate",
        canDoAfter: "Plan a trip and handle the boat at the dock.",
        howToEarn: "Pass a check trip.",
        classes: [{ slug: "running-a-boat", name: "Running a boat" }],
      },
      {
        number: 3,
        name: "Captain",
        canDoAfter: "Take a boat out on your own.",
        howToEarn: "Take your own crew out.",
        classes: [],
      },
    ]);
  });

  test("come with their words for the home page, the levels page and class pages", () => {
    assert.deepEqual(contentWith(validFiles).levelsPage(), {
      title: "How levels work",
      intro: "Classes build on each other.",
      classesLabel: "Classes that count toward it",
      howToEarnLabel: "How you earn it",
      home: {
        heading: "Levels",
        intro: "Start at Level 1 and move up as you learn.",
        link: "How levels work",
      },
      classPage: { countsToward: "Counts toward", link: "How levels work" },
    });
  });

  test("can each have a mark picture, set in content, and have none until then", () => {
    const content = withFiles({
      "content/levels.yaml": validLevels.replace(
        "    name: Deckhand\n",
        "    name: Deckhand\n    mark: /photos/marks/deckhand.png\n",
      ),
      "public/photos/marks/deckhand.png": "not really a picture",
    });

    assert.deepEqual(
      content.levels().map(({ number, mark }) => ({ number, mark })),
      [
        { number: 1, mark: "/photos/marks/deckhand.png" },
        { number: 2, mark: undefined },
        { number: 3, mark: undefined },
      ],
    );
    assert.doesNotThrow(() => content.validate());
  });

  test("have no mark picture when it is left empty", () => {
    const content = withFiles({
      "content/levels.yaml": validLevels.replace(
        "    name: Deckhand\n",
        "    name: Deckhand\n    mark:\n",
      ),
    });

    assert.equal(content.levels()[0].mark, undefined);
    assert.doesNotThrow(() => content.validate());
  });

  test("can be just one", () => {
    const content = withFiles({
      "content/levels.yaml": validLevels.replace(/^ {2}- number: 2[\s\S]*$/m, ""),
    });

    assert.deepEqual(
      content.levels().map(({ name }) => name),
      ["Deckhand"],
    );
    assert.doesNotThrow(() => content.validate());
  });

  describe("bad levels fail with a plain message naming the file and the field", () => {
    test("levels numbered out of order", () => {
      const content = withFiles({
        "content/levels.yaml": validLevels.replace("number: 2", "number: 3"),
      });

      assert.throws(() => content.validate(), {
        message:
          /levels\.yaml: "levels\.1\.number" is 3, but the levels are numbered in order from 1, so this one must be 2\./,
      });
    });

    test("a level that is not a whole number", () => {
      const content = withFiles({
        "content/levels.yaml": validLevels.replace("number: 2", "number: 1.5"),
      });

      assert.throws(() => content.validate(), {
        message: /levels\.yaml: "levels\.1\.number" must be a whole number, such as 1\./,
      });
    });

    test("a mark picture that does not exist", () => {
      const content = withFiles({
        "content/levels.yaml": validLevels.replace(
          "    name: First mate\n",
          "    name: First mate\n    mark: /photos/marks/missing.png\n",
        ),
      });

      assert.throws(() => content.validate(), {
        message:
          /levels\.yaml: "levels\.1\.mark" points at \/photos\/marks\/missing\.png, but there is no such file in the public folder\./,
      });
    });

    test("a mark picture outside the photos folder", () => {
      const content = withFiles({
        "content/levels.yaml": validLevels.replace(
          "    name: First mate\n",
          "    name: First mate\n    mark: marks/first-mate.png\n",
        ),
      });

      assert.throws(() => content.validate(), {
        message:
          /levels\.yaml: "levels\.1\.mark" must be a picture in the public\/photos folder, written like "\/photos\/marks\/level-1\.png"\./,
      });
    });

    test("a level with no name", () => {
      const content = withFiles({
        "content/levels.yaml": validLevels.replace("    name: Captain\n", ""),
      });

      assert.throws(() => content.validate(), {
        message: /levels\.yaml: "levels\.2\.name" is missing\./,
      });
    });

    test("no levels at all", () => {
      const content = withFiles({
        "content/levels.yaml": validLevels.replace(
          /^levels:[\s\S]*$/m,
          "levels: []\n",
        ),
      });

      assert.throws(() => content.validate(), {
        message: /levels\.yaml: "levels" needs at least one level\./,
      });
    });

    test("a missing levels file", () => {
      const withoutLevels = { ...validFiles };
      delete withoutLevels["content/levels.yaml"];

      assert.throws(() => contentWith(withoutLevels).validate(), {
        message: /levels\.yaml: this file is missing\./,
      });
    });
  });
});

describe("the level a class counts toward", () => {
  test("is the level its file names by number", () => {
    const content = withFiles({ "content/subjects/gear.yaml": gearWithLevel("3") });

    assert.deepEqual(content.subject("gear")?.level, {
      number: 3,
      name: "Captain",
      canDoAfter: "Take a boat out on your own.",
        howToEarn: "Take your own crew out.",
    });
  });

  for (const level of ['"2"', '"2.0"']) {
    test(`can be written in quotes, like ${level}`, () => {
      const content = withFiles({ "content/subjects/gear.yaml": gearWithLevel(level) });

      assert.deepEqual(content.subject("gear")?.level, {
        number: 2,
        name: "First mate",
        canDoAfter: "Plan a trip and handle the boat at the dock.",
        howToEarn: "Pass a check trip.",
      });
    });
  }

  test("can be a placeholder until it is decided, and then counts toward no level", () => {
    const content = withFiles({
      "content/subjects/gear.yaml": gearWithLevel('"[LEVEL]"'),
    });

    assert.deepEqual(content.subject("gear")?.level, { placeholder: "[LEVEL]" });
    assert.deepEqual(
      content.levels()[0].classes.map(({ slug }) => slug),
      ["running-a-boat", "fishing"],
    );
    assert.doesNotThrow(() => content.validate());
  });

  describe("fails with a plain message naming the file and the field", () => {
    test("a level that doesn't exist, listing the ones that do", () => {
      const content = withFiles({
        "content/subjects/gear.yaml": gearWithLevel("4"),
      });

      assert.throws(() => content.validate(), {
        message:
          /subjects\/gear\.yaml: "level" is 4, but \S*content\/levels\.yaml has no level 4\. Its levels are 1, 2, 3\./,
      });
    });

    test("no level", () => {
      const content = withFiles({
        "content/subjects/gear.yaml": gearWithLevel(null),
      });

      assert.throws(() => content.validate(), {
        message:
          /subjects\/gear\.yaml: "level" is missing\. Give the number of the level this class counts toward in content\/levels\.yaml, such as 1, or a placeholder such as \[LEVEL\]\./,
      });
    });

    for (const level of ["Deckhand", "0", "1.5", "true"]) {
      test(`a level written as ${level}`, () => {
        const content = withFiles({
          "content/subjects/gear.yaml": gearWithLevel(level),
        });

        assert.throws(() => content.validate(), {
          message:
            /subjects\/gear\.yaml: "level" must be the number of a level in content\/levels\.yaml, such as 1, or a placeholder such as \[LEVEL\]\./,
        });
      });
    }

    test("an empty level", () => {
      const content = withFiles({
        "content/subjects/gear.yaml": gearWithLevel(""),
      });

      assert.throws(() => content.validate(), {
        message: /subjects\/gear\.yaml: "level" is empty\./,
      });
    });

    test("an empty level in quotes", () => {
      const content = withFiles({
        "content/subjects/gear.yaml": gearWithLevel('""'),
      });

      assert.throws(() => content.validate(), {
        message: /subjects\/gear\.yaml: "level" is empty\./,
      });
    });

    // A number in brackets must never pass for a placeholder, which would
    // count toward no level. Without quotes, YAML reads [2] as a list.
    for (const [written, level] of [
      ["in brackets and quotes", '"[2]"'],
      ["as a decimal in brackets", '"[2.0]"'],
      ["with a trailing point in brackets", '"[2.]"'],
      ["in brackets", "[2]"],
      ["in brackets with a space", "[2 ]"],
      ["in brackets with a comma", "[2,]"],
      ['as a list line, "- 2"', "\n  - 2"],
    ]) {
      test(`a level number written ${written}`, () => {
        const content = withFiles({
          "content/subjects/gear.yaml": gearWithLevel(level),
        });

        assert.throws(() => content.validate(), {
          message:
            /subjects\/gear\.yaml: "level" has the number in brackets or a list\. Write the number alone, such as 2\./,
        });
      });
    }

    test("a number in brackets that can't be a level's number suggests 1", () => {
      for (const level of ['"[0]"', "[0]", "[1.5]"]) {
        const content = withFiles({
          "content/subjects/gear.yaml": gearWithLevel(level),
        });

        assert.throws(() => content.validate(), {
          message:
            /subjects\/gear\.yaml: "level" has the number in brackets or a list\. Write the number alone, such as 1\./,
        });
      }
    });

    for (const [written, level] of [
      ["several numbers", "\n  - 1\n  - 2"],
      ["a placeholder", '\n  - "[LEVEL]"'],
      ["several numbers in brackets", "[1, 2]"],
    ]) {
      test(`a level written as a list of ${written}`, () => {
        const content = withFiles({
          "content/subjects/gear.yaml": gearWithLevel(level),
        });

        assert.throws(() => content.validate(), {
          message:
            /subjects\/gear\.yaml: "level" must be one level number, such as 1, or a placeholder such as \[LEVEL\], not a list \(square brackets, or lines starting "- ", make a list\)\./,
        });
      });
    }

    test("a level written as an empty list", () => {
      const content = withFiles({
        "content/subjects/gear.yaml": gearWithLevel("[]"),
      });

      assert.throws(() => content.validate(), {
        message: /subjects\/gear\.yaml: "level" is empty\./,
      });
    });

    test("while the levels file has a problem of its own, that problem is told instead", () => {
      const content = withFiles({
        "content/levels.yaml": validLevels.replace("number: 2", "number: 3"),
        "content/subjects/gear.yaml": gearWithLevel("4"),
      });

      assert.throws(() => content.validate(), (error: Error) => {
        assert.match(error.message, /"levels\.1\.number" is 3/);
        assert.doesNotMatch(error.message, /has no level 4/);
        return true;
      });
    });
  });

  test("a placeholder level is in the placeholder list, so no class launches without one", () => {
    const found = withFiles({
      "content/subjects/gear.yaml": gearWithLevel('"[LEVEL]"'),
    })
      .placeholders()
      .filter(({ file }) => file.endsWith("gear.yaml"));

    assert.deepEqual(
      found.map(({ field, placeholder }) => ({ field, placeholder })),
      [{ field: "level", placeholder: "[LEVEL]" }],
    );
  });
});
