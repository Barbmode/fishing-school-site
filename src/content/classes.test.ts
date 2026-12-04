import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { ContentError } from "./index.ts";
import {
  contentWith,
  subjectFile,
  validClasses,
  validFiles,
  validHome,
} from "./test-content.ts";

/** The subjects' file names, which are also their web addresses. */
function slugs(subjects: { slug: string }[]) {
  return subjects.map(({ slug }) => slug);
}

describe("subjects and class versions", () => {
  test("load in the order the classes list gives, each with its class versions", () => {
    const subjects = contentWith(validFiles).subjects();

    assert.deepEqual(slugs(subjects), ["fishing", "running-a-boat", "gear"]);
    assert.deepEqual(subjects[1], {
      slug: "running-a-boat",
      name: "Running a boat",
      summary: "One line about Running a boat.",
      photo: {
        description: "A photo of Running a boat",
        aspectRatio: { width: 4, height: 3 },
      },
      versions: [{ audience: "adults" }, { audience: "families" }],
    });
  });

  test("each audience's view has only the subjects with a class version for that audience, in order", () => {
    const content = contentWith(validFiles);

    assert.deepEqual(slugs(content.subjects("everyone")), [
      "fishing",
      "running-a-boat",
      "gear",
    ]);
    assert.deepEqual(slugs(content.subjects("adults")), [
      "fishing",
      "running-a-boat",
      "gear",
    ]);
    assert.deepEqual(slugs(content.subjects("families")), [
      "fishing",
      "running-a-boat",
    ]);
    assert.deepEqual(slugs(content.subjects("kids")), ["fishing"]);
  });

  test("an audience with no class versions has an empty view", () => {
    const content = contentWith({
      ...validFiles,
      "content/subjects/fishing.yaml": subjectFile("Fishing", ["adults"]),
    });

    assert.deepEqual(content.subjects("kids"), []);
  });

  describe("bad subjects fail with a plain message naming the file and the field", () => {
    test("a subject in the list with no file", () => {
      const content = contentWith({
        ...validFiles,
        "content/classes.yaml": validClasses.replace("  - gear", "  - knots"),
      });

      assert.throws(() => content.subjects(), {
        message: /content\/subjects\/knots\.yaml: this file is missing\./,
      });
    });

    test("a subject file that is not in the list", () => {
      const content = contentWith({
        ...validFiles,
        "content/subjects/knots.yaml": subjectFile("Knots", ["adults"]),
      });

      assert.throws(() => content.subjects(), {
        message:
          /content\/subjects\/knots\.yaml: is not in the "subjects" list in \S*content\/classes\.yaml/,
      });
    });

    test("a subject file that doesn't end in .yaml", () => {
      const content = contentWith({
        ...validFiles,
        "content/subjects/knots.yml": subjectFile("Knots", ["adults"]),
      });

      assert.throws(() => content.subjects(), {
        message:
          /content\/subjects\/knots\.yml: must end in "\.yaml", like fishing\.yaml\./,
      });
    });

    test("a class version with an empty audience", () => {
      const content = contentWith({
        ...validFiles,
        "content/subjects/gear.yaml": subjectFile("Gear", [""]),
      });

      assert.throws(() => content.subjects(), {
        message: /gear\.yaml: "versions\.0\.audience" is empty\./,
      });
    });

    test("two class versions for the same audience", () => {
      const content = contentWith({
        ...validFiles,
        "content/subjects/gear.yaml": subjectFile("Gear", [
          "adults",
          "kids",
          "adults",
        ]),
      });

      assert.throws(() => content.subjects(), {
        message:
          /gear\.yaml: "versions\.2\.audience" repeats "adults"; a subject has one class version for each group\./,
      });
    });

    test("a class version for an unknown audience", () => {
      const content = contentWith({
        ...validFiles,
        "content/subjects/gear.yaml": subjectFile("Gear", ["teens"]),
      });

      assert.throws(() => content.subjects(), {
        message:
          /content\/subjects\/gear\.yaml: "versions\.0\.audience" must be adults, families or kids\./,
      });
    });

    test("a class version with no audience", () => {
      const content = contentWith({
        ...validFiles,
        "content/subjects/gear.yaml": subjectFile("Gear", ["adults"]).replace(
          "- audience: adults",
          "- {}",
        ),
      });

      assert.throws(() => content.subjects(), {
        message: /gear\.yaml: "versions\.0\.audience" is missing\./,
      });
    });

    test("a subject with no class versions", () => {
      const content = contentWith({
        ...validFiles,
        "content/subjects/gear.yaml": subjectFile("Gear", []).replace(
          "versions:",
          "versions: []",
        ),
      });

      assert.throws(() => content.subjects(), {
        message: /gear\.yaml: "versions" needs at least one class version\./,
      });
    });

    test("a subject named like one of the classes list's views", () => {
      const content = contentWith({
        ...validFiles,
        "content/classes.yaml": validClasses.replace("  - gear", "  - kids"),
        "content/subjects/kids.yaml": subjectFile("Kids", ["kids"]),
      });

      assert.throws(() => content.subjects(), {
        message:
          /content\/classes\.yaml: "subjects\.2" can't be "kids", because \/classes\/kids is the classes list for kids\./,
      });
    });

    test("a subject name that can't be a web address", () => {
      const content = contentWith({
        ...validFiles,
        "content/classes.yaml": validClasses.replace(
          "  - running-a-boat",
          "  - Running a boat",
        ),
      });

      assert.throws(() => content.subjects(), {
        message:
          /classes\.yaml: "subjects\.1" must be written in small letters, numbers and hyphens, like "running-a-boat"\./,
      });
    });

    test("a subject listed twice", () => {
      const content = contentWith({
        ...validFiles,
        "content/classes.yaml": validClasses.replace(
          "  - gear",
          "  - gear\n  - fishing",
        ),
      });

      assert.throws(() => content.subjects(), {
        message:
          /classes\.yaml: "subjects\.3" repeats "fishing"; list each subject once\./,
      });
    });
  });

  test("every subject's problems are reported at once, and each problem once", () => {
    const content = contentWith({
      ...validFiles,
      "content/classes.yaml": validClasses.replace(/^noClasses:.*$/m, ""),
      "content/subjects/fishing.yaml": subjectFile("Fishing", ["teens"]),
      "content/subjects/gear.yaml": subjectFile("Gear", ["adults"]).replace(
        /^summary:.*$/m,
        "",
      ),
    });

    assert.throws(
      () => content.validate(),
      (error: unknown) => {
        assert.ok(error instanceof ContentError);
        assert.deepEqual(
          error.problems.map(
            ({ file, field }) =>
              `${file.slice(file.lastIndexOf("content/"))} ${field}`,
          ),
          [
            "content/classes.yaml noClasses",
            "content/subjects/fishing.yaml versions.0.audience",
            "content/subjects/gear.yaml summary",
          ],
        );
        return true;
      },
    );
  });
});

describe("the classes list", () => {
  test("has a label and a title for each of its views", () => {
    assert.deepEqual(contentWith(validFiles).classesPage(), {
      subjects: ["fishing", "running-a-boat", "gear"],
      views: {
        everyone: { label: "Everyone", title: "All our classes" },
        adults: { label: "Adults", title: "Classes for adults" },
        families: { label: "Families", title: "Classes for families" },
        kids: { label: "Kids", title: "Classes for kids" },
      },
      noClasses: "There are no classes for this group yet.",
    });
  });

  test("must have every view", () => {
    const content = contentWith({
      ...validFiles,
      "content/classes.yaml": validClasses.replace(
        /^ {2}families:\n.*\n.*\n/m,
        "",
      ),
    });

    assert.throws(() => content.classesPage(), {
      message: /classes\.yaml: "views\.families" is missing\./,
    });
  });
});

describe("the home page's doors", () => {
  test('the "My kid" door must give the age range', () => {
    const content = contentWith({
      ...validFiles,
      "content/home.yaml": validHome.replace(/^ {6}ageRange:.*$/m, ""),
    });

    assert.throws(() => content.homePage(), {
      message: /home\.yaml: "whosLearning\.doors\.kids\.ageRange" is missing\./,
    });
  });

  test('the age range can be written as a number, or with "Ages" in front', () => {
    function ageRange(value: string) {
      return contentWith({
        ...validFiles,
        "content/home.yaml": validHome.replace('"[AGES]"', value),
      }).homePage().whosLearning.doors.kids.ageRange;
    }

    assert.equal(ageRange("12"), "12");
    assert.equal(ageRange("Ages 8 to 12"), "8 to 12");
    assert.equal(ageRange("ages 8-12"), "8-12");
    assert.equal(ageRange('"[AGES]"'), "[AGES]");
  });

  test("only the kids' door has an age range", () => {
    const content = contentWith({
      ...validFiles,
      "content/home.yaml": validHome.replace(
        "      description: Classes you take together.",
        '      description: Classes you take together.\n      ageRange: "[AGES]"',
      ),
    });

    assert.throws(() => content.homePage(), {
      message:
        /home\.yaml: "whosLearning\.doors\.families\.ageRange" is not a field this file can have/,
    });
  });
});
