import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { contentWith, subjectFile, validFiles } from "./test-content.ts";

/** The content with the gear subject's file given extra lines. */
function gearWith(lines: string) {
  return contentWith({
    ...validFiles,
    "content/subjects/gear.yaml": `${subjectFile("Gear", ["adults"])}${lines}`,
  });
}

function gear(lines: string) {
  return gearWith(lines).subject("gear")!;
}

describe("a class page's details", () => {
  test('"what you\'ll learn" is a list in the subject\'s file, kept in order', () => {
    assert.deepEqual(
      gear(`
whatYoullLearn:
  - Choose a rod and reel for the fish you're after
  - Rig a line with a hook, weight and float
`).whatYoullLearn,
      [
        "Choose a rod and reel for the fish you're after",
        "Rig a line with a hook, weight and float",
      ],
    );
  });

  test("what to bring, what we provide, and safety and weather are lists too", () => {
    const { whatToBring, whatWeProvide, safetyAndWeather } = gear(`
whatToBring:
  - Sunscreen and a hat
  - "[FOOTWEAR]"
whatWeProvide:
  - Rods, reels and tackle
safetyAndWeather:
  - Everyone wears a life jacket on the water
  - "[STUDENTS PER INSTRUCTOR] students per instructor"
`);
    assert.deepEqual(whatToBring, ["Sunscreen and a hat", "[FOOTWEAR]"]);
    assert.deepEqual(whatWeProvide, ["Rods, reels and tackle"]);
    assert.deepEqual(safetyAndWeather, [
      "Everyone wears a life jacket on the water",
      "[STUDENTS PER INSTRUCTOR] students per instructor",
    ]);
  });

  test("each section's heading is in the words every class page shares", () => {
    const words = contentWith(validFiles).classPage();
    assert.deepEqual(
      [
        words.whatYoullLearn.heading,
        words.whatToBring.heading,
        words.whatWeProvide.heading,
        words.safetyAndWeather.heading,
        words.takeNext.heading,
      ],
      [
        "What you'll learn",
        "What to bring",
        "What we provide",
        "Safety and weather",
        "What to take next",
      ],
    );
  });

  test("a list written on one line says to put each item on its own line", () => {
    assert.throws(() => gear("whatToBring: Sunscreen and a hat\n"), {
      message:
        /subjects\/gear\.yaml: "whatToBring" must be a list, each item on a line starting with "- "\./,
    });
  });

  test("a list left out of the subject's file, or left with nothing in it, is empty, so its section is left out", () => {
    const subject = gear(`
whatToBring:
whatWeProvide: []
`);
    assert.deepEqual(
      [
        subject.whatYoullLearn,
        subject.whatToBring,
        subject.whatWeProvide,
        subject.safetyAndWeather,
      ],
      [[], [], [], []],
    );
  });
});

describe('"what to take next"', () => {
  test("names one other subject, which the page shows with its name and one line", () => {
    assert.deepEqual(gear("takeNext: running-a-boat\n").takeNext, {
      slug: "running-a-boat",
      name: "Running a boat",
      summary: "One line about Running a boat.",
    });
  });

  test("can be left out, or left empty, and then the page has no such section", () => {
    assert.equal(gear("").takeNext, undefined);
    assert.equal(gear("takeNext:\n").takeNext, undefined);
    assert.equal(gear('takeNext: ""\n').takeNext, undefined);
  });

  test("must name a subject in the subjects list", () => {
    assert.throws(() => gearWith("takeNext: knots\n").validate(), {
      name: "ContentError",
      message:
        /subjects\/gear\.yaml: "takeNext" names "knots", but there is no such subject\. Use one from the "subjects" list in .*classes\.yaml: running-a-boat or fishing\./,
    });
  });

  test("can't name the subject itself", () => {
    assert.throws(() => gearWith("takeNext: gear\n").validate(), {
      name: "ContentError",
      message:
        /subjects\/gear\.yaml: "takeNext" names this subject itself; suggest a different one\./,
    });
  });
});

describe("a placeholder written without quotes", () => {
  // YAML reads [SUNSCREEN] without quotes as a list holding SUNSCREEN, so it
  // would show without its brackets or highlight, and the placeholder list
  // would miss it.
  test("fails as a whole list, saying to put it in quotes", () => {
    assert.throws(() => gear("whatToBring: [SUNSCREEN]\n"), {
      name: "ContentError",
      message:
        /subjects\/gear\.yaml: "whatToBring" has \[SUNSCREEN\] without quotes\. Put it in quotes, like "\[SUNSCREEN\]", or it can't be read as a placeholder\./,
    });
  });

  test("fails as one line of a list, or as a field's text", () => {
    assert.throws(
      () => gear("whatToBring:\n  - Sunscreen\n  - [FOOTWEAR: TBC]\n"),
      { message: /"whatToBring\.1" has \[FOOTWEAR: TBC\] without quotes/ },
    );
    assert.throws(() => gear("takeNext: [NEXT SUBJECT]\n"), {
      message: /"takeNext" has \[NEXT SUBJECT\] without quotes/,
    });
  });

  // A number in brackets, such as [8], is no placeholder, but YAML can't
  // read a line starting with one either.
  for (const start of ["[STUDENTS]", "[8]"]) {
    test(`at the start of a line, like ${start}, fails saying to put the line in quotes`, () => {
      assert.throws(
        () => gear(`safetyAndWeather:\n  - ${start} students per instructor\n`),
        {
          name: "ContentError",
          message:
            /subjects\/gear\.yaml: could not be read \(.*line \d+.*\)\. A line that starts with square brackets must be in quotes, like "\[PRICE\] per person"\./,
        },
      );
    });
  }

  test("isn't confused with a list of several things written in brackets", () => {
    assert.deepEqual(gear("whatToBring: [SUNSCREEN, HAT]\n").whatToBring, [
      "SUNSCREEN",
      "HAT",
    ]);
  });

  test("isn't one when it is only a number, which makes the field a list", () => {
    assert.throws(() => gear("takeNext: [2]\n"), {
      name: "ContentError",
      message:
        /subjects\/gear\.yaml: "takeNext" must be text, not a list \(square brackets, or lines starting "- ", make a list\)\./,
    });
  });

  test("is fine in quotes", () => {
    assert.deepEqual(gear('whatToBring: ["[SUNSCREEN]"]\n').whatToBring, [
      "[SUNSCREEN]",
    ]);
  });
});

test("a reference to something the file never names fails with the file named", () => {
  // In YAML, *name repeats a value named &name earlier in the file.
  assert.throws(() => gear("takeNext: *fishing\n"), {
    name: "ContentError",
    message: /subjects\/gear\.yaml: could not be read \(.*alias/i,
  });
});
