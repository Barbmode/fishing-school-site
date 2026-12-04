import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, test } from "node:test";

import {
  createContent,
  placeholderList,
  type FoundPlaceholder,
} from "./index.ts";
import {
  contentWith,
  subjectFile,
  validFiles,
  validHome,
  validSettings,
} from "./test-content.ts";

/** Valid content with every placeholder filled in. */
const filledFiles: Readonly<Record<string, string>> = {
  ...validFiles,
  "content/site.yaml": validSettings
    .replace('"[SCHOOL NAME]"', "Tampa Bay Fishing School")
    .replace('"[EMAIL]"', "hello@example.com"),
  "content/home.yaml": validHome
    .replace("[SCHOOL NAME]", "us")
    .replace('"[AGES]"', "8 to 12"),
};

/**
 * The placeholders found, with each file shown from the content folder on
 * (content/site.yaml), since the tests' content folders are made in a
 * temporary folder.
 */
function found(files: Readonly<Record<string, string>>): FoundPlaceholder[] {
  return contentWith(files)
    .placeholders()
    .map(({ file, ...rest }) => ({
      file: file.slice(file.lastIndexOf("/content/") + 1),
      ...rest,
    }));
}

describe("the placeholder list", () => {
  test("lists every placeholder in the content, with its file and its field, file by file", () => {
    assert.deepEqual(found(validFiles), [
      {
        file: "content/home.yaml",
        field: "supportingLine",
        placeholder: "[SCHOOL NAME]",
      },
      {
        file: "content/home.yaml",
        field: "whosLearning.doors.kids.ageRange",
        placeholder: "[AGES]",
      },
      {
        file: "content/site.yaml",
        field: "schoolName",
        placeholder: "[SCHOOL NAME]",
      },
      { file: "content/site.yaml", field: "email", placeholder: "[EMAIL]" },
    ]);
  });

  test("lists a class version's placeholder sign-up URL, so no class launches without one", () => {
    const gear = subjectFile("Gear", ["adults", "kids"]).replace(
      "https://signup.example.com/gear/kids",
      '"[SIGN-UP URL]"',
    );

    assert.deepEqual(
      found({ "content/subjects/gear.yaml": gear }),
      [
        {
          file: "content/subjects/gear.yaml",
          field: "versions.1.signUpUrl",
          placeholder: "[SIGN-UP URL]",
        },
      ],
    );
  });

  test("lists each placeholder in a field that has more than one", () => {
    assert.deepEqual(
      found({
        "content/site.yaml": validSettings.replace(
          /^description:.*$/m,
          "description: Classes at [LOCATION 1] and [LOCATION 2].",
        ),
      }).filter(({ field }) => field === "description"),
      [
        { file: "content/site.yaml", field: "description", placeholder: "[LOCATION 1]" },
        { file: "content/site.yaml", field: "description", placeholder: "[LOCATION 2]" },
      ],
    );
  });

  test("searches Markdown files in any folder, in their front matter and their text", () => {
    const report = [
      "---",
      "# The report's headline and photo. [BRACKETS] mark placeholders.",
      "headline: Snook at [LOCATION 1]",
      "photo:",
      "  description: A snook caught by [INSTRUCTOR]",
      "---",
      "",
      "We fished the flats by [LOCATION 1] this morning.",
      "",
      "Call [PHONE] to book.",
      "",
    ].join("\n");

    assert.deepEqual(
      found({ "content/fishing-reports/2026-12-01.md": report }),
      [
        { field: "headline", placeholder: "[LOCATION 1]" },
        { field: "photo.description", placeholder: "[INSTRUCTOR]" },
        { field: "body", placeholder: "[LOCATION 1]" },
        { field: "body", placeholder: "[PHONE]" },
      ].map((rest) => ({ file: "content/fishing-reports/2026-12-01.md", ...rest })),
    );
  });

  test("searches the whole of a Markdown file with no front matter as its text", () => {
    assert.deepEqual(
      found({ "content/policies.md": "# Privacy\n\nEmail [EMAIL] to ask.\n" }),
      [{ file: "content/policies.md", field: "body", placeholder: "[EMAIL]" }],
    );
  });

  test("is empty when every fact is filled in", () => {
    assert.deepEqual(contentWith(filledFiles).placeholders(), []);
  });

  test("skips files the site doesn't read, such as a photo left in the content folder", () => {
    assert.deepEqual(
      found({ "content/photo.jpg": "\u00ff\u00d8[A]\u0000[PHOTO]" }),
      [],
    );
  });

  test("names the file when a file can't be read", () => {
    assert.throws(
      () => contentWith({ "content/site.yaml": "schoolName: [unclosed" }).placeholders(),
      { name: "ContentError", message: /site\.yaml: could not be read/ },
    );
  });

  test("says so when the content folder is missing", () => {
    const missing = path.join(tmpdir(), "no-such-folder", "content");
    assert.throws(
      () => createContent({
          dir: missing,
          publicDir: missing,
          preview: false,
        }).placeholders(),
      { name: "ContentError", message: /content: this folder is missing/ },
    );
  });

  test("passes over folders, even one named like a content file", () => {
    assert.deepEqual(
      found({ "content/old.yaml/notes.md": "Call [PHONE]." }),
      [{ file: "content/old.yaml/notes.md", field: "body", placeholder: "[PHONE]" }],
    );
  });

  test("finds a Markdown file's front matter after a byte order mark", () => {
    assert.deepEqual(
      found({
        "content/report.md": "\uFEFF---\n# [BRACKETS] mark placeholders.\nheadline: Snook\n---\nAt [LOCATION 1].\n",
      }),
      [{ file: "content/report.md", field: "body", placeholder: "[LOCATION 1]" }],
    );
  });

  test("leaves out bracketed examples in comments, which never show on the site", () => {
    assert.deepEqual(
      found({
        "content/site.yaml": `# Anything in [BRACKETS] is a placeholder, like [PHONE].\n${validSettings}`,
      }),
      [
        { file: "content/site.yaml", field: "schoolName", placeholder: "[SCHOOL NAME]" },
        { file: "content/site.yaml", field: "email", placeholder: "[EMAIL]" },
      ],
    );
  });
});

describe("what the placeholder commands print", () => {
  const some: FoundPlaceholder[] = [
    { file: "content/home.yaml", field: "supportingLine", placeholder: "[SCHOOL NAME]" },
    { file: "content/subjects/gear.yaml", field: "versions.0.signUpUrl", placeholder: "[SIGN-UP URL]" },
  ];

  test("the list gives each placeholder's file, field and placeholder, then the total", () => {
    assert.equal(
      placeholderList(some),
      [
        "Placeholders left in the content:",
        '  content/home.yaml: "supportingLine" has [SCHOOL NAME]',
        '  content/subjects/gear.yaml: "versions.0.signUpUrl" has [SIGN-UP URL]',
        "2 placeholders in all.",
      ].join("\n"),
    );
    assert.match(placeholderList(some.slice(1)), /\n1 placeholder in all\.$/);
  });

  test("the list says so when there are none", () => {
    assert.equal(placeholderList([]), "No placeholders left in the content.");
  });

  test("a placeholder that is the whole of its file is listed without a field", () => {
    const list = placeholderList(found({ "content/notes.yaml": '"[NOTES]"' }));
    assert.match(list, /^  content\/notes\.yaml has \[NOTES\]$/m);
  });
});

describe("the launch check", () => {
  test("fails, with the list, while any placeholder is left", () => {
    const content = contentWith(validFiles);
    assert.deepEqual(content.launchCheck(), {
      ready: false,
      message: [
        "Not ready to launch: fill in every placeholder below, then run the launch check again.",
        placeholderList(content.placeholders()),
      ].join("\n"),
    });
  });

  test("passes when every fact is filled in", () => {
    assert.deepEqual(contentWith(filledFiles).launchCheck(), {
      ready: true,
      message: "Ready to launch: no placeholders left in the content.",
    });
  });

  test("fails while the content has problems, so a folder that isn't the content can't pass", () => {
    const { ready, message } = contentWith({}).launchCheck();
    assert.equal(ready, false);
    assert.match(
      message,
      /^Not ready to launch: fix these problems with the content first\.\n[\s\S]*site\.yaml: this file is missing\./,
    );
  });
});
