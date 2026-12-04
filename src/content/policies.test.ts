import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { toString } from "mdast-util-to-string";

import { type Policy } from "./index.ts";
import { contentWith, policyFile, validFiles } from "./test-content.ts";

/** Each policy's id and title, in the order given. */
function idsAndTitles(policies: Policy[]) {
  return policies.map(({ id, title }) => `${id}: ${title}`);
}

describe("the policies", () => {
  test("load in the page's order (waiver, privacy, photo consent), each with its title and Markdown text", () => {
    const policies = contentWith(validFiles).policies();

    assert.deepEqual(idsAndTitles(policies), [
      "waiver: Waiver",
      "privacy: Privacy",
      "photo-consent: Photo consent",
    ]);
    assert.equal(
      toString(policies[1].body),
      "We keep your details private.",
    );
  });

  test("come with the policies page's title and intro", () => {
    assert.deepEqual(contentWith(validFiles).policiesPage(), {
      title: "Waiver and policies",
      intro: "What you agree to when you sign up.",
    });
  });

  test("keep their text's paragraphs, headings, lists and links for the page to draw", () => {
    const waiver = contentWith({
      ...validFiles,
      "content/policies/waiver.md": policyFile(
        "Waiver",
        `You take part at your own risk.

## What we ask of you

- Wear a life jacket on the water.
- Follow the [safety rules](/about).
`,
      ),
    }).policies()[0];

    assert.deepEqual(
      waiver.body.children.map(({ type }) => type),
      ["paragraph", "heading", "list"],
    );
  });

  test("wording still to come is in the placeholder list, with its file, so the site can't launch without it", () => {
    const content = contentWith({
      ...validFiles,
      "content/policies/privacy.md": policyFile(
        "Privacy",
        "[PRIVACY POLICY FROM THE ATTORNEY]\n",
      ),
    });

    assert.deepEqual(
      content.placeholders().map(({ file, field, placeholder }) => ({
        file: file.slice(file.lastIndexOf("/content/") + 1),
        field,
        placeholder,
      })).filter(({ file }) => file.includes("policies")),
      [
        {
          file: "content/policies/privacy.md",
          field: "body",
          placeholder: "[PRIVACY POLICY FROM THE ATTORNEY]",
        },
      ],
    );
  });

  describe("bad policies fail with a plain message naming the file", () => {
    /** Valid content with these policy files changed, by name: text, or null for no file. */
    function withPolicies(files: Readonly<Record<string, string | null>>) {
      const changed = { ...validFiles };
      for (const [name, text] of Object.entries(files)) {
        const key = `content/policies/${name}`;
        if (text === null) delete changed[key as keyof typeof changed];
        else changed[key] = text;
      }
      return contentWith(changed);
    }

    test("a policy with no file", () => {
      assert.throws(
        () => withPolicies({ "photo-consent.md": null }).validate(),
        { message: /policies\/photo-consent\.md: this file is missing\./ },
      );
    });

    test("a file in the folder that is no policy", () => {
      assert.throws(
        () =>
          withPolicies({
            "refunds.md": policyFile("Refunds", "No refunds.\n"),
          }).validate(),
        {
          message:
            /policies\/refunds\.md: is not one of the policies, so it would not show on the site\. The policies page shows waiver\.md, privacy\.md, photo-consent\.md\./,
        },
      );
    });

    test("no title at the top", () => {
      assert.throws(
        () => withPolicies({ "waiver.md": "You take part at your own risk.\n" }).validate(),
        {
          message:
            /policies\/waiver\.md: must start with its title between two "---" lines, like the example in .*policies\.yaml\./,
        },
      );
    });

    test("an empty title", () => {
      assert.throws(
        () => withPolicies({ "waiver.md": policyFile('""', "Text.\n") }).validate(),
        { message: /policies\/waiver\.md: "title" is empty\./ },
      );
    });

    test("no text", () => {
      assert.throws(
        () => withPolicies({ "privacy.md": policyFile("Privacy", "\n") }).validate(),
        {
          message:
            /policies\/privacy\.md: "body" is empty\. Write the policy below the second "---" line, or a placeholder such as \[PRIVACY WORDING\] until it is ready\./,
        },
      );
    });

    test("HTML in the text, giving the file's own line", () => {
      assert.throws(
        () =>
          withPolicies({
            "waiver.md": policyFile(
              "Waiver",
              "You take part at your own risk.\n\n<b>Sign below</b>\n",
            ),
          }).validate(),
        {
          message:
            /policies\/waiver\.md: "body" has HTML in it \("<b>"\), which the site doesn't show\. Write it as plain text instead on line 6\./,
        },
      );
    });

    test("every bad policy is told at once", () => {
      assert.throws(
        () =>
          withPolicies({
            "waiver.md": null,
            "privacy.md": policyFile("Privacy", "\n"),
          }).validate(),
        { message: /waiver\.md: this file is missing\.\n.*privacy\.md: "body" is empty/ },
      );
    });
  });
});
