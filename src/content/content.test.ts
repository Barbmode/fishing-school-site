import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, test } from "node:test";

import {
  ContentError,
  contentOptionsFrom,
  createContent,
  splitPlaceholders,
} from "./index.ts";

const validSettings = `
schoolName: "[SCHOOL NAME]"
phone: "[PHONE]"
email: "[EMAIL]"
signUpUrl: "https://signup.example.com/school"
hideFromSearch: true
emailCapture: false
`;

const validHome = `
headline: Learn to fish and run a boat on Tampa Bay
supportingLine: Classes for adults, families and kids, taught by [SCHOOL NAME].
hero:
  description: Students casting from a dock at sunrise
  aspectRatio: "4:3"
`;

/** Makes a content folder (and an empty public folder) holding the given files. */
function contentFolder(files: Record<string, string>) {
  const root = mkdtempSync(path.join(tmpdir(), "content-test-"));
  const dir = path.join(root, "content");
  const publicDir = path.join(root, "public");
  mkdirSync(dir);
  mkdirSync(publicDir);
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(root, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return createContent({ dir, publicDir });
}

describe("content module", () => {
  test("loads site settings and home page content as typed objects", () => {
    const content = contentFolder({
      "content/site.yaml": validSettings,
      "content/home.yaml": validHome,
    });

    assert.deepEqual(content.siteSettings(), {
      schoolName: "[SCHOOL NAME]",
      phone: "[PHONE]",
      email: "[EMAIL]",
      signUpUrl: "https://signup.example.com/school",
      hideFromSearch: true,
      emailCapture: false,
    });
    assert.deepEqual(content.homePage(), {
      headline: "Learn to fish and run a boat on Tampa Bay",
      supportingLine:
        "Classes for adults, families and kids, taught by [SCHOOL NAME].",
      hero: {
        description: "Students casting from a dock at sunrise",
        aspectRatio: { width: 4, height: 3 },
      },
    });
  });

  describe("bad content fails with a plain message naming the file and the field", () => {
    test("a missing required field", () => {
      const content = contentFolder({
        "content/site.yaml": validSettings,
        "content/home.yaml": validHome.replace(/^headline:.*$/m, ""),
      });

      assert.throws(() => content.homePage(), {
        message: /home\.yaml: "headline" is missing/,
      });
    });

    test("a bad value", () => {
      const content = contentFolder({
        "content/site.yaml": validSettings,
        "content/home.yaml": validHome.replace('"4:3"', "wide"),
      });

      assert.throws(() => content.homePage(), {
        message: /home\.yaml: "hero\.aspectRatio" must be written like "4:3"/,
      });
    });

    test("a misspelled field", () => {
      const content = contentFolder({
        "content/site.yaml": validSettings.replace("phone:", "phoen:"),
        "content/home.yaml": validHome,
      });

      assert.throws(() => content.siteSettings(), {
        message: /site\.yaml: "phoen" is not a field this file can have/,
      });
    });

    test("a missing file", () => {
      const content = contentFolder({ "content/site.yaml": validSettings });

      assert.throws(() => content.homePage(), {
        message: /home\.yaml: this file is missing/,
      });
    });

    test("a file that is not valid YAML", () => {
      const content = contentFolder({
        "content/site.yaml": validSettings,
        "content/home.yaml": 'headline: "Learn to fish\nhero: [',
      });

      assert.throws(() => content.homePage(), {
        message: /home\.yaml: could not be read \(.*line \d+/,
      });
    });

    test("a photo that does not exist", () => {
      const content = contentFolder({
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
    const content = contentFolder({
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
    const content = contentFolder({
      "content/site.yaml": validSettings,
      "content/home.yaml": validHome,
    });

    assert.doesNotThrow(() => content.validate());
  });

  test("a photo that exists is returned with its address", () => {
    const content = contentFolder({
      "content/site.yaml": validSettings,
      "content/home.yaml": `${validHome}  src: /photos/hero.jpg\n`,
      "public/photos/hero.jpg": "not really a photo",
    });

    assert.equal(content.homePage().hero.src, "/photos/hero.jpg");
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

    test("brackets around ordinary lower-case words are not placeholders", () => {
      assert.deepEqual(splitPlaceholders("Bring water [and a hat]"), [
        { text: "Bring water [and a hat]", placeholder: false },
      ]);
    });
  });
});
