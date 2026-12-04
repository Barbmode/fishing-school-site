import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  contentWith,
  validEmailCapture,
  validFiles,
  validSettings,
} from "./test-content.ts";

describe("email capture", () => {
  test("is switched off or on by a site setting", () => {
    assert.equal(contentWith(validFiles).siteSettings().emailCapture, false);
    assert.equal(
      contentWith({
        ...validFiles,
        "content/site.yaml": validSettings.replace(
          "emailCapture: false",
          "emailCapture: true",
        ),
      }).siteSettings().emailCapture,
      true,
    );
  });

  test("loads its words: heading, line, field label, privacy line and link, and what it says when it works and when it fails", () => {
    assert.deepEqual(contentWith(validFiles).emailCapture(), {
      heading: "Hear about new dates",
      text: "No date that works? We'll email you when new classes open.",
      label: "Email address",
      privacyLine:
        "We only use your email to tell you about new dates. Unsubscribe any time.",
      privacyLink: "Our privacy policy",
      confirmation: "Thanks. We'll email you when new dates open.",
      failure: "Sorry, that didn't work. Please try again.",
    });
  });

  test("its words are checked while it is switched off, so switching it on can't break the site", () => {
    const content = contentWith({
      ...validFiles,
      "content/email-capture.yaml": validEmailCapture.replace(
        /^privacyLine:.*$/m,
        "",
      ),
    });

    assert.equal(content.siteSettings().emailCapture, false);
    assert.throws(() => content.validate(), {
      message: /email-capture\.yaml: "privacyLine" is missing\./,
    });
  });
});
