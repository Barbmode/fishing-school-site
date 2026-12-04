import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { Levels } from "./index.ts";
import {
  contentWith,
  subjectFile,
  validFiles,
  validLevels,
} from "./test-content.ts";

/** The content with the gear subject counting toward this level, as its file names it. */
function gearAt(level: number | string) {
  return contentWith({
    ...validFiles,
    "content/subjects/gear.yaml": subjectFile("Gear", ["adults"], ["sam"], level),
  });
}

describe("levels", () => {
  test("are in the levels file's order, numbered from 1, each with its name and what a student can do after it", () => {
    assert.deepEqual(contentWith(validFiles).levels().levels, [
      { number: 1, name: "Deckhand", canDo: "Cast and land a fish from the dock." },
      { number: 2, name: "First mate", canDo: "Fish from a boat and help run it." },
      { number: 3, name: "Captain", canDo: "Run a boat and take others fishing." },
    ]);
  });

  test("come with the words around them on the levels page, the home page and the class pages", () => {
    const words: Partial<Levels> = { ...contentWith(validFiles).levels() };
    delete words.levels;
    assert.deepEqual(words, {
      title: "How levels work",
      intro: "Every class counts toward a level, so you can see where to start.",
      onHome: { heading: "Levels", intro: "Our classes build on each other." },
      link: "How levels work",
      classesHeading: "Classes that count toward it",
    });
  });

  test("must have at least one level", () => {
    const content = contentWith({
      ...validFiles,
      "content/levels.yaml": validLevels.replace(/^levels:\n[\s\S]*$/m, "levels: []\n"),
    });
    assert.throws(() => content.validate(), {
      name: "ContentError",
      message: /levels\.yaml: "levels" needs at least one level\./,
    });
  });

  test("each needs what a student can do after it", () => {
    const content = contentWith({
      ...validFiles,
      "content/levels.yaml": validLevels.replace(
        "    canDo: Fish from a boat and help run it.\n",
        "",
      ),
    });
    assert.throws(() => content.validate(), {
      name: "ContentError",
      message: /levels\.yaml: "levels\.1\.canDo" is missing\./,
    });
  });
});

describe("the level a class counts toward", () => {
  test("is named in the subject's file by the level's number, and comes with that level", () => {
    assert.deepEqual(gearAt(2).subject("gear")!.level, {
      number: 2,
      name: "First mate",
      canDo: "Fish from a boat and help run it.",
    });
  });

  test('can be written in quotes, like "2"', () => {
    assert.deepEqual(gearAt("2").subject("gear")!.level, {
      number: 2,
      name: "First mate",
      canDo: "Fish from a boat and help run it.",
    });
  });

  test("can be a placeholder while it is undecided, and is then in the placeholder list", () => {
    const content = gearAt("[LEVEL]");
    assert.deepEqual(content.subject("gear")!.level, { placeholder: "[LEVEL]" });
    assert.deepEqual(
      content
        .placeholders()
        .filter(({ file }) => file.endsWith("gear.yaml"))
        .map(({ field, placeholder }) => ({ field, placeholder })),
      [{ field: "level", placeholder: "[LEVEL]" }],
    );
  });

  test("is required", () => {
    const content = contentWith({
      ...validFiles,
      "content/subjects/gear.yaml": subjectFile("Gear", ["adults"]).replace(
        "level: 1\n",
        "",
      ),
    });
    assert.throws(() => content.validate(), {
      name: "ContentError",
      message:
        /subjects\/gear\.yaml: "level" is missing\. Give the number of the level this class counts toward, from content\/levels\.yaml, like 1, or a placeholder such as \[LEVEL\]\./,
    });
  });

  test("must be the number of a level in the levels file", () => {
    assert.throws(() => gearAt(4).validate(), {
      name: "ContentError",
      message:
        /subjects\/gear\.yaml: "level" is 4, but .*levels\.yaml has 3 levels\. It must be 1, 2 or 3, or a placeholder such as \[LEVEL\]\./,
    });
  });

  test("must be a number, not a level's name", () => {
    assert.throws(() => gearAt("Deckhand").validate(), {
      name: "ContentError",
      message:
        /subjects\/gear\.yaml: "level" must be the number of the level this class counts toward, from content\/levels\.yaml, like 1, or a placeholder such as \[LEVEL\]\./,
    });
  });

  test("must be written without brackets, which would make it a placeholder", () => {
    for (const written of ['"[2]"', "[2]"]) {
      const content = contentWith({
        ...validFiles,
        "content/subjects/gear.yaml": subjectFile("Gear", ["adults"]).replace(
          "level: 1\n",
          `level: ${written}\n`,
        ),
      });
      assert.throws(() => content.validate(), {
        name: "ContentError",
        message:
          /subjects\/gear\.yaml: "level" has its number in brackets\. Write the number alone, like 2\./,
      });
    }
  });

  test("left empty, says so", () => {
    assert.throws(() => gearAt("").validate(), {
      name: "ContentError",
      message:
        /subjects\/gear\.yaml: "level" is empty\. Give the number of the level this class counts toward/,
    });
  });

  test("a problem with it doesn't hide a problem with what to take next", () => {
    const content = contentWith({
      ...validFiles,
      "content/subjects/gear.yaml": `${subjectFile("Gear", ["adults"], ["sam"], 4)}takeNext: knots\n`,
    });
    assert.throws(
      () => content.validate(),
      (error: Error) => {
        assert.match(error.message, /subjects\/gear\.yaml: "level" is 4/);
        assert.match(error.message, /subjects\/gear\.yaml: "takeNext" names "knots"/);
        return true;
      },
    );
  });

  test("isn't checked while the levels file has a problem of its own, which is reported instead", () => {
    const content = contentWith({
      ...validFiles,
      "content/levels.yaml": validLevels.replace(/^levels:\n[\s\S]*$/m, "levels: []\n"),
    });
    assert.throws(
      () => content.validate(),
      (error: Error) => {
        assert.match(error.message, /levels\.yaml: "levels" needs at least one level/);
        assert.doesNotMatch(error.message, /subjects\//);
        return true;
      },
    );
  });

  test("is still checked when the levels file has a problem elsewhere", () => {
    const content = contentWith({
      ...validFiles,
      "content/levels.yaml": validLevels.replace("title: How levels work\n", ""),
      "content/subjects/gear.yaml": subjectFile("Gear", ["adults"], ["sam"], 4),
    });
    assert.throws(
      () => content.validate(),
      (error: Error) => {
        assert.match(error.message, /levels\.yaml: "title" is missing/);
        assert.match(error.message, /subjects\/gear\.yaml: "level" is 4/);
        return true;
      },
    );
  });
});

describe("the classes that count toward a level", () => {
  test("are the subjects naming it, in the subjects' order, each with its name and one line", () => {
    const content = contentWith({
      ...validFiles,
      "content/subjects/running-a-boat.yaml": subjectFile(
        "Running a boat",
        ["adults"],
        ["sam"],
        2,
      ),
    });
    assert.deepEqual(content.classesToward(1), [
      { slug: "fishing", name: "Fishing", summary: "One line about Fishing." },
      { slug: "gear", name: "Gear", summary: "One line about Gear." },
    ]);
    assert.deepEqual(content.classesToward(2), [
      {
        slug: "running-a-boat",
        name: "Running a boat",
        summary: "One line about Running a boat.",
      },
    ]);
    assert.deepEqual(content.classesToward(3), []);
  });

  test("leave out a class whose level is still a placeholder", () => {
    assert.deepEqual(
      gearAt("[LEVEL]")
        .classesToward(1)
        .map(({ slug }) => slug),
      ["fishing", "running-a-boat"],
    );
  });
});
