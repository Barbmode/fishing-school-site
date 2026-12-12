import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { contentWith, validFiles } from "./test-content.ts";

/** Valid content with one change: these files instead. */
function withFiles(files: Readonly<Record<string, string>>) {
  return contentWith({ ...validFiles, ...files });
}

/** Valid content with this as its proof lines file. */
function withProofLines(file: string) {
  return withFiles({ "content/proof-lines.yaml": file });
}

describe("proof lines", () => {
  test("load in content order, each one sentence as written", () => {
    assert.deepEqual(contentWith(validFiles).proofLines(), [
      "We have taught on Tampa Bay since 2015.",
      "Every instructor holds a captain's license.",
    ]);
  });

  test("can be an empty list, as they start, or left empty, for none", () => {
    for (const file of ["proofLines: []\n", "proofLines:\n"]) {
      const content = withProofLines(file);
      assert.deepEqual(content.proofLines(), [], file);
      assert.doesNotThrow(() => content.validate(), file);
    }
  });

  describe("bad proof lines fail with a plain message naming the file and the field", () => {
    test("a line with an unquoted colon, which YAML reads as a group of fields", () => {
      const content = withProofLines(
        "proofLines:\n  - Captain's license: since 2015\n",
      );

      assert.throws(() => content.validate(), {
        message: /proof-lines\.yaml: "proofLines\.0" must be text\./,
      });
    });

    test("an empty line", () => {
      const content = withProofLines(
        'proofLines:\n  - We have taught on Tampa Bay since 2015.\n  - ""\n',
      );

      assert.throws(() => content.validate(), {
        message: /proof-lines\.yaml: "proofLines\.1" is empty\./,
      });
    });

    test("one line written without a list", () => {
      const content = withProofLines(
        "proofLines: We have taught on Tampa Bay since 2015.\n",
      );

      assert.throws(() => content.validate(), {
        message:
          /proof-lines\.yaml: "proofLines" must be a list, each item on a line starting with "- "\./,
      });
    });

    test("a missing file", () => {
      const files = { ...validFiles };
      delete files["content/proof-lines.yaml"];

      assert.throws(() => contentWith(files).validate(), {
        message: /proof-lines\.yaml: this file is missing\./,
      });
    });
  });

  describe("are content like any other", () => {
    test("a placeholder in a proof line is in the placeholder list, with its field", () => {
      const found = withProofLines(
        "proofLines:\n  - We have taught on Tampa Bay since [YEAR].\n",
      )
        .placeholders()
        .filter(({ file }) => file.endsWith("proof-lines.yaml"));

      assert.deepEqual(
        found.map(({ field, placeholder }) => ({ field, placeholder })),
        [{ field: "proofLines.0", placeholder: "[YEAR]" }],
      );
    });

    test("the launch check fails while a proof line has a placeholder, and names it", () => {
      const { ready, message } = withProofLines(
        "proofLines:\n  - We have taught on Tampa Bay since [YEAR].\n",
      ).launchCheck();

      assert.equal(ready, false);
      assert.match(message, /proof-lines\.yaml: "proofLines\.0" has \[YEAR\]/);
    });

    test("the launch check fails while the proof lines have a problem", () => {
      const { ready, message } = withProofLines(
        "proofLines:\n  - Insured: yes\n",
      ).launchCheck();

      assert.equal(ready, false);
      assert.match(
        message,
        /^Not ready to launch: fix these problems with the content first\.\n[\s\S]*proof-lines\.yaml: "proofLines\.0" must be text\./,
      );
    });
  });
});
