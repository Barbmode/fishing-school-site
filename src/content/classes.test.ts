import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { ContentError, lowestStartingPrice } from "./index.ts";
import {
  contentWith,
  subjectFile,
  validClasses,
  validClassPage,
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

    assert.deepEqual(slugs(subjects), ["running-a-boat", "fishing", "gear"]);
    assert.deepEqual(subjects[0], {
      slug: "running-a-boat",
      name: "Running a boat",
      summary: "One line about Running a boat.",
      photo: {
        description: "A photo of Running a boat",
        aspectRatio: { width: 4, height: 3 },
      },
      level: {
        number: 1,
        name: "Deckhand",
        canDoAfter: "Cast, tie a knot and land a fish.",
        howToEarn: "Finish any class.",
      },
      location: {
        id: "ramp",
        name: "Picnic Island boat ramp",
        address: "7409 Picnic Island Blvd, Tampa, FL 33616",
        parking: "Free parking beside the ramp.",
      },
      versions: [
        {
          audience: "adults",
          length: "3 hours",
          startingPrice: { display: "$95", dollars: 95 },
          signUpUrl: "https://signup.example.com/running-a-boat/adults",
        },
        {
          audience: "families",
          length: "3 hours",
          startingPrice: { display: "$95", dollars: 95 },
          signUpUrl: "https://signup.example.com/running-a-boat/families",
        },
      ],
      whatYoullLearn: [],
      whatToBring: [],
      whatWeProvide: [],
      safetyAndWeather: [],
      instructors: [
        {
          id: "sam",
          name: "Sam Rivera",
          about: "Licensed captain who has fished Tampa Bay for twenty years.",
          photo: {
            description: "Sam at the helm",
            aspectRatio: { width: 1, height: 1 },
          },
        },
      ],
    });
  });

  describe("a class version's starting price", () => {
    /** The starting price of a gear class whose file gives it as `value`. */
    function startingPrice(value: string) {
      return contentWith({
        ...validFiles,
        "content/subjects/gear.yaml": subjectFile("Gear", ["adults"]).replace(
          "startingPrice: 95",
          `startingPrice: ${value}`,
        ),
      }).subjects()[2].versions[0].startingPrice;
    }

    test("is shown in dollars, with a comma in the thousands and cents only when there are some", () => {
      assert.deepEqual(startingPrice("95"), { display: "$95", dollars: 95 });
      assert.deepEqual(startingPrice("1200"), {
        display: "$1,200",
        dollars: 1200,
      });
      assert.deepEqual(startingPrice("49.5"), {
        display: "$49.50",
        dollars: 49.5,
      });
    });

    test('can be written with a dollar sign, like "$1,200"', () => {
      assert.deepEqual(startingPrice('"$1,200"'), {
        display: "$1,200",
        dollars: 1200,
      });
      assert.deepEqual(startingPrice("$95"), { display: "$95", dollars: 95 });
    });

    test("is rounded to whole cents", () => {
      assert.deepEqual(startingPrice("95.000000001"), {
        display: "$95",
        dollars: 95,
      });
    });

    test("can't be left empty", () => {
      assert.throws(() => startingPrice(""), {
        message: /gear\.yaml: "versions\.0\.startingPrice" is empty\./,
      });
    });

    test("can be a placeholder, which has no amount yet", () => {
      assert.deepEqual(startingPrice('"[PRICE]"'), {
        display: "[PRICE]",
        dollars: null,
      });
    });

    test("can be left out", () => {
      const content = contentWith({
        ...validFiles,
        "content/subjects/gear.yaml": subjectFile("Gear", ["adults"]).replace(
          /^ +startingPrice:.*\n/m,
          "",
        ),
      });

      assert.equal(content.subjects()[2].versions[0].startingPrice, undefined);
    });

    for (const value of ["about 95", "0", "-20", "95.999", "true", '"[95]"']) {
      test(`can't be ${value}`, () => {
        assert.throws(() => startingPrice(value), {
          message:
            /gear\.yaml: "versions\.0\.startingPrice" must be a price in dollars, like 95 or \$1,200, or a placeholder such as \[PRICE\]\./,
        });
      });
    }
  });

  describe("a subject's lowest starting price", () => {
    /**
     * The lowest starting price of a gear class with a version for each
     * price given, in order. `null` leaves that version's price out.
     */
    function lowestOf(prices: (string | null)[]) {
      const audiences = ["adults", "families", "kids"];
      const versions = prices.map(
        (price, index) =>
          `  - audience: ${audiences[index]}\n` +
          "    length: 3 hours\n" +
          (price === null ? "" : `    startingPrice: ${price}\n`) +
          `    signUpUrl: https://signup.example.com/gear/${audiences[index]}\n`,
      );
      const file = subjectFile("Gear", []).replace(
        "versions:\n",
        `versions:\n${versions.join("")}`,
      );
      const gear = contentWith({
        ...validFiles,
        "content/subjects/gear.yaml": file,
      }).subjects()[2];
      return lowestStartingPrice(gear.versions);
    }

    test("is the cheapest of its class versions' starting prices", () => {
      assert.deepEqual(lowestOf(["95", "60", "150"]), {
        display: "$60",
        dollars: 60,
      });
    });

    test("leaves out class versions with no starting price", () => {
      assert.deepEqual(lowestOf([null, "150", null]), {
        display: "$150",
        dollars: 150,
      });
    });

    test("is none when no class version has a starting price", () => {
      assert.equal(lowestOf([null, null]), undefined);
    });

    test("is the first placeholder while any price is a placeholder, since the lowest can't be known yet", () => {
      assert.deepEqual(lowestOf(["95", '"[PRICE: FAMILY DAY]"', '"[PRICE]"']), {
        display: "[PRICE: FAMILY DAY]",
        dollars: null,
      });
    });
  });

  test("a class version's sign-up URL can be a placeholder until the sign-up platform is chosen", () => {
    const content = contentWith({
      ...validFiles,
      "content/subjects/gear.yaml": subjectFile("Gear", ["adults"]).replace(
        "https://signup.example.com/gear/adults",
        '"[SIGN-UP URL: GEAR]"',
      ),
    });

    assert.equal(
      content.subjects()[2].versions[0].signUpUrl,
      "[SIGN-UP URL: GEAR]",
    );
  });

  test("each audience's view has only the subjects with a class version for that audience, in order", () => {
    const content = contentWith(validFiles);

    assert.deepEqual(slugs(content.subjects("everyone")), [
      "running-a-boat",
      "fishing",
      "gear",
    ]);
    assert.deepEqual(slugs(content.subjects("adults")), [
      "running-a-boat",
      "fishing",
      "gear",
    ]);
    assert.deepEqual(slugs(content.subjects("families")), [
      "running-a-boat",
      "fishing",
    ]);
    assert.deepEqual(slugs(content.subjects("kids")), ["fishing"]);
  });

  test("one subject can be found by its slug, and an unknown slug finds none", () => {
    const content = contentWith(validFiles);

    assert.equal(content.subject("running-a-boat")?.name, "Running a boat");
    assert.equal(content.subject("knots"), undefined);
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

    test("a subject file that can't be read, such as a folder with its name", () => {
      const files: Record<string, string> = { ...validFiles };
      delete files["content/subjects/gear.yaml"];
      files["content/subjects/gear.yaml/notes.md"] = "Notes.";
      const content = contentWith(files);

      assert.throws(() => content.subjects(), {
        name: "ContentError",
        message: /subjects\/gear\.yaml: could not be read/,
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
          "- audience: adults\n    ",
          "- ",
        ),
      });

      assert.throws(() => content.subjects(), {
        message: /gear\.yaml: "versions\.0\.audience" is missing\./,
      });
    });

    test("a class version whose sign-up URL isn't a web address", () => {
      const content = contentWith({
        ...validFiles,
        "content/subjects/gear.yaml": subjectFile("Gear", ["adults"]).replace(
          "https://signup.example.com/gear/adults",
          "signup.example.com/gear",
        ),
      });

      assert.throws(() => content.subjects(), {
        message:
          /gear\.yaml: "versions\.0\.signUpUrl" must be a web address starting with "https:\/\/", or a placeholder such as \[SIGN-UP URL\]\./,
      });
    });

    test("a class version with no length", () => {
      const content = contentWith({
        ...validFiles,
        "content/subjects/gear.yaml": subjectFile("Gear", ["adults"]).replace(
          /^ +length:.*\n/m,
          "",
        ),
      });

      assert.throws(() => content.subjects(), {
        message: /gear\.yaml: "versions\.0\.length" is missing\./,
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
          /classes\.yaml: "subjects\.0" must be written in small letters, numbers and hyphens, like "running-a-boat"\./,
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
      subjects: ["running-a-boat", "fishing", "gear"],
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

describe("the words every class page shares", () => {
  test('name each group\'s class version under "Pick your class" and say who it is for', () => {
    assert.deepEqual(contentWith(validFiles).classPage().pickYourClass, {
      heading: "Pick your class",
      versions: {
        adults: {
          name: "Adult class",
          whoFor: "For adults learning on their own.",
        },
        families: {
          name: "Family day",
          whoFor: "For parents and kids learning together.",
        },
        kids: {
          name: "Kids' camp",
          whoFor: "For kids learning with other kids.",
        },
      },
    });
  });

  test('give "Who teaches this class" its heading and the words of its link to About us', () => {
    assert.deepEqual(contentWith(validFiles).classPage().whoTeaches, {
      heading: "Who teaches this class",
      aboutLink: {
        one: "More about your instructor",
        several: "More about your instructors",
      },
    });
  });

  test("must have words for every group", () => {
    const content = contentWith({
      ...validFiles,
      "content/class-page.yaml": validClassPage.replace(
        /^ {4}families:\n.*\n.*\n/m,
        "",
      ),
    });

    assert.throws(() => content.validate(), {
      message:
        /class-page\.yaml: "pickYourClass\.versions\.families" is missing\./,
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
