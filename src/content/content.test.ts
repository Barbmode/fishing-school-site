import assert from "node:assert/strict";
import path from "node:path";
import { describe, test } from "node:test";

import {
  ContentError,
  contentOptionsFrom,
  createContent,
  siteContentOptionsFrom,
  splitPlaceholders,
} from "./index.ts";
import {
  contentWith,
  validFiles,
  validHome,
  validNotFound,
  validSettings,
} from "./test-content.ts";

describe("content module", () => {
  test("loads site settings and home page content as typed objects", () => {
    const content = contentWith(validFiles);

    assert.deepEqual(content.siteSettings(), {
      schoolName: "[SCHOOL NAME]",
      description: "Classes in running a boat and fishing on Tampa Bay.",
      area: "Tampa Bay, Florida",
      phone: { display: "(813) 555-0100", dial: "+18135550100" },
      email: "[EMAIL]",
      signUpUrl: "https://signup.example.com/school",
      merchandiseLine: "Add a school cap when you sign up.",
      hideFromSearch: true,
      emailCapture: false,
    });
    assert.deepEqual(content.homePage(), {
      headline: "Learn to run a boat and fish Tampa Bay",
      supportingLine:
        "Classes for adults, families and kids, taught by [SCHOOL NAME].",
      whosLearning: {
        heading: "Who's learning?",
        doors: {
          adults: {
            title: "Just me",
            description: "Classes for grown-ups learning on their own.",
            photo: {
              description: "A student reeling in a fish",
              aspectRatio: { width: 4, height: 5 },
            },
          },
          families: {
            title: "My family",
            description: "Classes you take together.",
            photo: {
              description: "A family holding up their catch",
              aspectRatio: { width: 4, height: 5 },
            },
          },
          kids: {
            title: "My kid",
            description: "Camps where kids learn with other kids.",
            ageRange: "[AGES]",
            photo: {
              description: "A kid holding a fishing rod",
              aspectRatio: { width: 4, height: 5 },
            },
          },
        },
      },
      whatWeTeach: { heading: "What we teach" },
      pickADate: {
        heading: "Pick a date",
        text: "See every class we have coming up, and sign up.",
      },
      hero: {
        description: "Students casting from a dock at sunrise",
        aspectRatio: {
          phone: { width: 4, height: 3 },
          desktop: { width: 5, height: 2 },
        },
      },
      whosTeaching: {
        heading: "Who's teaching",
        text: "We are licensed captains who grew up fishing Tampa Bay.",
        photo: {
          description: "An instructor showing a student a knot",
          aspectRatio: { width: 3, height: 2 },
        },
        aboutLink: "More about us",
      },
    });
  });

  test("loads the not-found page's words", () => {
    const content = contentWith({ "content/not-found.yaml": validNotFound });

    assert.deepEqual(content.notFoundPage(), {
      title: "Page not found",
      heading: "We can't find that page",
      message: "The link may be out of date.",
    });
  });

  describe("bad content fails with a plain message naming the file and the field", () => {
    test("a missing required field", () => {
      const content = contentWith({
        "content/site.yaml": validSettings,
        "content/home.yaml": validHome.replace(/^headline:.*$/m, ""),
      });

      assert.throws(() => content.homePage(), {
        message: /home\.yaml: "headline" is missing/,
      });
    });

    test("a bad value", () => {
      const content = contentWith({
        "content/site.yaml": validSettings,
        "content/home.yaml": validHome.replace('"4:3"', "wide"),
      });

      assert.throws(() => content.homePage(), {
        message:
          /home\.yaml: "hero\.aspectRatio\.phone" must be written like "4:3"/,
      });
    });

    test("a top photo with one shape, where it needs one for a phone and one for desktop", () => {
      const content = contentWith({
        "content/site.yaml": validSettings,
        "content/home.yaml": validHome.replace(
          /^  aspectRatio:\n    phone: "4:3"\n    desktop: "5:2"$/m,
          '  aspectRatio: "4:3"',
        ),
      });

      assert.throws(() => content.homePage(), {
        message:
          /home\.yaml: "hero\.aspectRatio" must give a shape for a phone and one for desktop, each on its own line under it, such as phone: "4:3" and desktop: "5:2"\./,
      });
    });

    test("a door with no photo slot", () => {
      const content = contentWith({
        "content/site.yaml": validSettings,
        "content/home.yaml": validHome.replace(
          /^      photo:\n        description: A family holding up their catch\n        aspectRatio: "4:5"\n/m,
          "",
        ),
      });

      assert.throws(() => content.homePage(), {
        message: /home\.yaml: "whosLearning\.doors\.families\.photo" is missing/,
      });
    });

    test("a door's photo that does not exist", () => {
      const content = contentWith({
        "content/site.yaml": validSettings,
        "content/home.yaml": validHome.replace(
          'description: A kid holding a fishing rod\n        aspectRatio: "4:5"\n',
          'description: A kid holding a fishing rod\n        aspectRatio: "4:5"\n        src: /photos/missing.jpg\n',
        ),
      });

      assert.throws(() => content.homePage(), {
        message:
          /home\.yaml: "whosLearning\.doors\.kids\.photo\.src" points at \/photos\/missing\.jpg, but there is no such file in the public folder/,
      });
    });

    test("a top photo with no shape for desktop", () => {
      const content = contentWith({
        "content/site.yaml": validSettings,
        "content/home.yaml": validHome.replace(/^    desktop: "5:2"$/m, ""),
      });

      assert.throws(() => content.homePage(), {
        message: /home\.yaml: "hero\.aspectRatio\.desktop" is missing/,
      });
    });

    test("a value of the wrong kind", () => {
      const content = contentWith({
        "content/site.yaml": validSettings.replace(
          "hideFromSearch: true",
          "hideFromSearch: yes please",
        ),
        "content/home.yaml": validHome.replace(
          /^headline:.*$/m,
          "headline: 42",
        ),
      });

      assert.throws(() => content.validate(), {
        message:
          /site\.yaml: "hideFromSearch" must be true or false\.\n.*home\.yaml: "headline" must be text\./,
      });
    });

    test("a misspelled field", () => {
      const content = contentWith({
        "content/site.yaml": validSettings.replace("phone:", "phoen:"),
        "content/home.yaml": validHome,
      });

      assert.throws(() => content.siteSettings(), {
        message: /site\.yaml: "phoen" is not a field this file can have/,
      });
    });

    test("a missing file", () => {
      const content = contentWith({ "content/site.yaml": validSettings });

      assert.throws(() => content.homePage(), {
        message: /home\.yaml: this file is missing/,
      });
    });

    test("a file that is not valid YAML", () => {
      const content = contentWith({
        "content/site.yaml": validSettings,
        "content/home.yaml": 'headline: "Learn to fish\nhero: [',
      });

      assert.throws(() => content.homePage(), {
        message: /home\.yaml: could not be read \(.*line \d+/,
      });
    });

    test("a photo that does not exist", () => {
      const content = contentWith({
        "content/site.yaml": validSettings,
        "content/home.yaml": `${validHome}  src: /photos/missing.jpg\n`,
      });

      assert.throws(() => content.homePage(), {
        message:
          /home\.yaml: "hero\.src" points at \/photos\/missing\.jpg, but there is no such file in the public folder/,
      });
    });
  });

  test("validating reports the problems in every file at once", () => {
    const content = contentWith({
      ...validFiles,
      "content/site.yaml": validSettings.replace(/^email:.*$/m, ""),
      "content/home.yaml": validHome.replace(/^supportingLine:.*$/m, ""),
    });

    assert.throws(() => content.validate(), (error: unknown) => {
      assert.ok(error instanceof ContentError);
      assert.deepEqual(
        error.problems.map(({ field, message }) => ({ field, message })),
        [
          { field: "email", message: "is missing" },
          { field: "supportingLine", message: "is missing" },
        ],
      );
      return true;
    });
  });

  test("valid content passes validation", () => {
    const content = contentWith(validFiles);

    assert.doesNotThrow(() => content.validate());
  });

  test("a photo that exists is returned with its address", () => {
    const content = contentWith({
      "content/site.yaml": validSettings,
      "content/home.yaml": `${validHome}  src: /photos/hero.jpg\n`,
      "public/photos/hero.jpg": "not really a photo",
    });

    assert.equal(content.homePage().hero.src, "/photos/hero.jpg");
  });

  test("a door's photo that exists is returned with its address", () => {
    const content = contentWith({
      "content/site.yaml": validSettings,
      "content/home.yaml": validHome.replace(
        'description: A student reeling in a fish\n        aspectRatio: "4:5"\n',
        'description: A student reeling in a fish\n        aspectRatio: "4:5"\n        src: /photos/reeling-in.jpg\n',
      ),
      "public/photos/reeling-in.jpg": "not really a photo",
    });

    assert.deepEqual(content.homePage().whosLearning.doors.adults.photo, {
      description: "A student reeling in a fish",
      aspectRatio: { width: 4, height: 5 },
      src: "/photos/reeling-in.jpg",
    });
  });

  describe("the school's line", () => {
    function schoolLine(settings: string) {
      return contentWith({
        "content/site.yaml": settings,
        "content/home.yaml": validHome,
      }).siteSettings().schoolLine;
    }

    test("is loaded with the other site settings", () => {
      assert.equal(
        schoolLine(`${validSettings}schoolLine: Learn. Catch. Teach.\n`),
        "Learn. Catch. Teach.",
      );
    });

    test("can be left out, or left empty, for no line", () => {
      assert.equal(schoolLine(validSettings), undefined);
      assert.equal(schoolLine(`${validSettings}schoolLine:\n`), undefined);
      // As the owner leaves it by deleting the words between the quotes.
      assert.equal(schoolLine(`${validSettings}schoolLine: ""\n`), undefined);
      assert.equal(schoolLine(`${validSettings}schoolLine: "  "\n`), undefined);
    });

    test("must be text", () => {
      assert.throws(() => schoolLine(`${validSettings}schoolLine: 42\n`), {
        message: /site\.yaml: "schoolLine" must be text/,
      });
    });
  });

  describe("the school's phone number", () => {
    function phone(value: string) {
      return contentWith({
        "content/site.yaml": validSettings.replace(
          '"(813) 555-0100"',
          JSON.stringify(value),
        ),
        "content/home.yaml": validHome,
      }).siteSettings().phone;
    }

    test("is shown as written and dialled with its country code", () => {
      assert.deepEqual(phone("813.555.0100"), {
        display: "813.555.0100",
        dial: "+18135550100",
      });
      assert.deepEqual(phone("+1 813 555 0100"), {
        display: "+1 813 555 0100",
        dial: "+18135550100",
      });
    });

    test("cannot be dialled while it is a placeholder", () => {
      assert.deepEqual(phone("[PHONE]"), { display: "[PHONE]", dial: null });
    });

    test("must include its area code", () => {
      assert.throws(() => phone("555-0100"), {
        message:
          /site\.yaml: "phone" must be a phone number with its area code, like \(813\) 555-0100, or a placeholder such as \[PHONE\]/,
      });
    });

    test("cannot have an area code starting with 0 or 1", () => {
      assert.throws(() => phone("(113) 555-0100"), { message: /"phone" must be/ });
      assert.throws(() => phone("(013) 555-0100"), { message: /"phone" must be/ });
    });
  });

  describe("choosing the content folder", () => {
    test("uses the content folder in the project by default", () => {
      assert.deepEqual(contentOptionsFrom({}), {
        dir: path.resolve("content"),
        publicDir: path.resolve("public"),
      });
    });

    test("can be pointed at fixture content with CONTENT_DIR", () => {
      assert.deepEqual(
        contentOptionsFrom({ CONTENT_DIR: "tests/fixtures/content" }),
        {
          dir: path.resolve("tests/fixtures/content"),
          publicDir: path.resolve("public"),
        },
      );
    });

    test("is the same for the site as for the content checks", () => {
      assert.equal(siteContentOptionsFrom({}).dir, path.resolve("content"));
      assert.equal(
        siteContentOptionsFrom({
          NODE_ENV: "production",
          CONTENT_DIR: "tests/fixtures/content",
        }).dir,
        path.resolve("tests/fixtures/content"),
      );
    });
  });

  describe("checking photo files", () => {
    test("happens in the content checks, even with NODE_ENV set to production", () => {
      assert.equal(
        contentOptionsFrom({ NODE_ENV: "production" }).publicDir,
        path.resolve("public"),
      );
    });

    test("happens when the site is built or developed", () => {
      for (const env of [
        {},
        { NODE_ENV: "development" },
        { NODE_ENV: "production", NEXT_PHASE: "phase-production-build" },
      ]) {
        assert.equal(
          siteContentOptionsFrom(env).publicDir,
          path.resolve("public"),
          JSON.stringify(env),
        );
      }
    });

    test("is skipped on the live server, which can't see the photos", () => {
      assert.equal(
        siteContentOptionsFrom({ NODE_ENV: "production" }).publicDir,
        null,
      );
    });

    test("lets the live server use a photo it can't see", () => {
      const files = {
        "content/site.yaml": validSettings,
        "content/home.yaml": `${validHome}  src: /photos/hero.jpg\n`,
      };

      assert.equal(
        contentWith(files, { checkPhotos: false }).homePage().hero.src,
        "/photos/hero.jpg",
      );
      assert.throws(() => contentWith(files).homePage(), {
        message: /no such file/,
      });
    });
  });

  test("the site's own content and the test fixture content are both valid", () => {
    for (const CONTENT_DIR of ["content", "tests/fixtures/content"]) {
      const content = createContent(contentOptionsFrom({ CONTENT_DIR }));
      assert.doesNotThrow(() => content.validate(), CONTENT_DIR);
    }
  });

  describe("placeholders", () => {
    test("text is split into plain parts and bracketed placeholders", () => {
      assert.deepEqual(
        splitPlaceholders("From [PRICE] at [LOCATION 1]. Call [SCHOOL NAME]"),
        [
          { text: "From ", placeholder: false },
          { text: "[PRICE]", placeholder: true },
          { text: " at ", placeholder: false },
          { text: "[LOCATION 1]", placeholder: true },
          { text: ". Call ", placeholder: false },
          { text: "[SCHOOL NAME]", placeholder: true },
        ],
      );
    });

    test("text with no placeholders is one plain part", () => {
      assert.deepEqual(splitPlaceholders("Learn to fish"), [
        { text: "Learn to fish", placeholder: false },
      ]);
    });

    test("placeholders can hold a colon, a question mark or brackets", () => {
      assert.deepEqual(splitPlaceholders("[TIME: TBC] [PRICE?] [AGE (KIDS)]"), [
        { text: "[TIME: TBC]", placeholder: true },
        { text: " ", placeholder: false },
        { text: "[PRICE?]", placeholder: true },
        { text: " ", placeholder: false },
        { text: "[AGE (KIDS)]", placeholder: true },
      ]);
    });

    test("a number in brackets, with no letter, is not a placeholder", () => {
      assert.deepEqual(splitPlaceholders("Up to [2] or [2.0] or [95] people"), [
        { text: "Up to [2] or [2.0] or [95] people", placeholder: false },
      ]);
    });

    test("brackets around ordinary lower-case words are not placeholders", () => {
      assert.deepEqual(splitPlaceholders("Bring water [and a hat]"), [
        { text: "Bring water [and a hat]", placeholder: false },
      ]);
    });
  });
});
