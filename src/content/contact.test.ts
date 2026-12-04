import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { contentWith, validContact, validFiles } from "./test-content.ts";

describe("the contact page", () => {
  test("loads its title, intro and the headings over the phone number and the email address", () => {
    assert.deepEqual(contentWith(validFiles).contactPage(), {
      title: "Contact us",
      intro: "Ask us anything about our classes.",
      phone: { heading: "Text or call" },
      email: { heading: "Email" },
    });
  });

  test("a heading left out fails, naming the file and the field", () => {
    const content = contentWith({
      ...validFiles,
      "content/contact.yaml": validContact.replace(
        /^email:\n {2}heading: Email$/m,
        "email: {}",
      ),
    });

    assert.throws(() => content.validate(), {
      message: /contact\.yaml: "email\.heading" is missing\./,
    });
  });
});
