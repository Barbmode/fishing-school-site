import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { parse } from "yaml";

import {
  ContentError,
  content as siteContent,
  contentOptionsFrom,
  forHowMany,
  isPlaceholder,
} from "./index.ts";
import {
  contentWith,
  subjectFile,
  validAbout,
  validCredentials,
  validFiles,
  validInstructors,
} from "./test-content.ts";

/** Valid content with one change: these files instead. */
function withFiles(files: Readonly<Record<string, string>>) {
  return contentWith({ ...validFiles, ...files });
}

/** validInstructors with Alex taken out, leaving Sam alone. */
const onlySam = validInstructors.replace(/^ {2}- id: alex[\s\S]*$/m, "");

describe("instructors", () => {
  test("load in content order, each with a name, one line and a photo", () => {
    assert.deepEqual(contentWith(validFiles).instructors(), [
      {
        id: "sam",
        name: "Sam Rivera",
        about: "Licensed captain who has fished Tampa Bay for twenty years.",
        photo: {
          description: "Sam at the helm",
          aspectRatio: { width: 1, height: 1 },
        },
      },
      {
        id: "alex",
        name: "Alex Chen",
        about: "Teaches the kids' camps.",
        photo: {
          description: "Alex on the dock",
          aspectRatio: { width: 1, height: 1 },
        },
      },
    ]);
  });

  test("can be just one", () => {
    const content = withFiles({ "content/instructors.yaml": onlySam });

    assert.deepEqual(
      content.instructors().map(({ name }) => name),
      ["Sam Rivera"],
    );
    assert.doesNotThrow(() => content.validate());
  });

  test("each class comes with the instructors its file names, in its order", () => {
    const content = withFiles({
      "content/subjects/fishing.yaml": subjectFile(
        "Fishing",
        ["adults"],
        ["alex", "sam"],
      ),
    });

    assert.deepEqual(
      content.subject("fishing")?.instructors.map(({ name }) => name),
      ["Alex Chen", "Sam Rivera"],
    );
    assert.deepEqual(
      content.subject("gear")?.instructors.map(({ name }) => name),
      ["Sam Rivera"],
    );
  });

  describe("bad instructors fail with a plain message naming the file and the field", () => {
    test("a class naming an instructor who doesn't exist, listing the ones who do", () => {
      const content = withFiles({
        "content/subjects/gear.yaml": subjectFile(
          "Gear",
          ["adults"],
          ["sam", "jordan"],
        ),
      });

      assert.throws(() => content.validate(), {
        message:
          /subjects\/gear\.yaml: "instructors\.1" is "jordan", but no instructor in .*content\/instructors\.yaml has that id\. The ids there are "sam", "alex"\./,
      });
      assert.throws(() => content.subject("gear"), { name: "ContentError" });
    });

    test("a class with no instructors", () => {
      const content = withFiles({
        "content/subjects/gear.yaml": subjectFile("Gear", ["adults"], []),
      });

      assert.throws(() => content.validate(), {
        message: /gear\.yaml: "instructors" is empty\./,
      });
    });

    test("a class that names no instructors at all", () => {
      const content = withFiles({
        "content/subjects/gear.yaml": subjectFile("Gear", ["adults"]).replace(
          /^instructors:\n.*\n/m,
          "",
        ),
      });

      assert.throws(() => content.validate(), {
        message: /gear\.yaml: "instructors" is missing\./,
      });
    });

    test("a class naming the same instructor twice", () => {
      const content = withFiles({
        "content/subjects/gear.yaml": subjectFile(
          "Gear",
          ["adults"],
          ["sam", "sam"],
        ),
      });

      assert.throws(() => content.validate(), {
        message:
          /gear\.yaml: "instructors\.1" repeats "sam"; list each instructor once\./,
      });
    });

    test("two instructors with the same id", () => {
      const content = withFiles({
        "content/instructors.yaml": validInstructors.replace(
          "id: alex",
          "id: sam",
        ),
      });

      assert.throws(() => content.validate(), {
        message:
          /instructors\.yaml: "instructors\.1\.id" repeats "sam"; give each instructor their own id\./,
      });
    });

    test("an id that isn't small letters, numbers and hyphens", () => {
      const content = withFiles({
        "content/instructors.yaml": validInstructors.replace(
          "id: alex",
          "id: Alex Chen",
        ),
      });

      assert.throws(() => content.validate(), {
        message:
          /instructors\.yaml: "instructors\.1\.id" must be written in small letters, numbers and hyphens/,
      });
    });

    test("no instructors at all", () => {
      const content = withFiles({
        "content/instructors.yaml": "instructors: []\n",
      });

      assert.throws(() => content.validate(), {
        message:
          /instructors\.yaml: "instructors" needs at least one instructor\./,
      });
    });

    test("an instructor with no name, or no photo description", () => {
      const content = withFiles({
        "content/instructors.yaml": validInstructors
          .replace("    name: Alex Chen\n", "")
          .replace("description: Sam at the helm", 'description: ""'),
      });

      assert.throws(
        () => content.validate(),
        (error: Error) => {
          assert.match(error.message, /"instructors\.1\.name" is missing\./);
          assert.match(
            error.message,
            /"instructors\.0\.photo\.description" is empty\./,
          );
          return true;
        },
      );
    });

    test("a broken instructors file is reported once, without blaming every class", () => {
      const content = withFiles({
        "content/instructors.yaml": validInstructors.replace(
          "    about: Teaches the kids' camps.\n",
          "",
        ),
      });

      assert.throws(
        () => content.validate(),
        (error: ContentError) => {
          assert.equal(error.problems.length, 1);
          assert.match(error.problems[0].file, /instructors\.yaml$/);
          assert.equal(error.problems[0].field, "instructors.1.about");
          return true;
        },
      );
    });
  });
});

describe("credentials", () => {
  test("on the live site, only the confirmed ones show, in content order", () => {
    assert.deepEqual(contentWith(validFiles).credentials(), {
      heading: "Credentials",
      notConfirmed: "(not confirmed yet)",
      credentials: [
        { credential: "US Coast Guard licensed captain", confirmed: true },
        { credential: "Insured for every class", confirmed: true },
      ],
    });
  });

  test("on a preview, those not confirmed yet show too, marked so they can be highlighted", () => {
    assert.deepEqual(contentWith(validFiles, { preview: true }).credentials(), {
      heading: "Credentials",
      notConfirmed: "(not confirmed yet)",
      credentials: [
        { credential: "US Coast Guard licensed captain", confirmed: true },
        {
          credential: "Background screened to work with kids",
          confirmed: false,
        },
        { credential: "Insured for every class", confirmed: true },
      ],
    });
  });

  test("with none confirmed, the live site shows none", () => {
    const content = withFiles({
      "content/credentials.yaml": validCredentials.replaceAll(
        "confirmed: true",
        "confirmed: false",
      ),
    });

    assert.deepEqual(content.credentials().credentials, []);
  });

  test("can be an empty list, written either way", () => {
    for (const list of ["credentials: []", "credentials:"]) {
      const content = withFiles({
        "content/credentials.yaml": `heading: Credentials\nnotConfirmed: (not confirmed yet)\n${list}\n`,
      });
      assert.deepEqual(content.credentials().credentials, [], list);
    }
  });

  describe("each must say whether it is confirmed, as true or false", () => {
    for (const [written, message] of [
      ["", /"credentials\.0\.confirmed" is missing\./],
      [
        "    confirmed: yes\n",
        /"credentials\.0\.confirmed" must be true or false\./,
      ],
      [
        '    confirmed: "true"\n',
        /"credentials\.0\.confirmed" must be true or false\./,
      ],
    ] as const) {
      test(JSON.stringify(written.trim() || "left out"), () => {
        const content = withFiles({
          "content/credentials.yaml": validCredentials.replace(
            "    confirmed: true\n",
            written,
          ),
        });
        assert.throws(() => content.validate(), {
          message: new RegExp(`credentials\\.yaml: ${message.source}`),
        });
      });
    }
  });
});

describe("telling the live site from a preview", () => {
  test("only Netlify's deploy previews and branch deploys are previews", () => {
    for (const [BUILD_CONTEXT, preview] of [
      ["deploy-preview", true],
      ["branch-deploy", true],
      ["production", false],
      ["dev", false],
      ["Deploy-Preview", false],
      ["", false],
      [undefined, false],
    ] as const) {
      assert.equal(
        contentOptionsFrom({ BUILD_CONTEXT }).preview,
        preview,
        String(BUILD_CONTEXT),
      );
    }
  });

  test("a production build fixes CONTEXT into the site, so the live server never shows an unconfirmed credential", async () => {
    // As Netlify builds the live site: CONTEXT is "production" while
    // next.config.ts is read, and the build writes BUILD_CONTEXT into the site.
    const config = await nextConfigBuiltWith("production");
    const options = contentOptionsFrom({ BUILD_CONTEXT: config.BUILD_CONTEXT });
    assert.equal(config.BUILD_CONTEXT, "production");
    assert.equal(options.preview, false);

    const live = contentWith(validFiles, { preview: options.preview });
    assert.ok(
      live.credentials().credentials.every(({ confirmed }) => confirmed),
    );
    assert.doesNotMatch(
      JSON.stringify(live.credentials()),
      /Background screened/,
    );
  });

  test("a deploy preview's build fixes CONTEXT into the site as a preview", async () => {
    const config = await nextConfigBuiltWith("deploy-preview");
    assert.equal(config.BUILD_CONTEXT, "deploy-preview");
    assert.equal(
      contentOptionsFrom({ BUILD_CONTEXT: config.BUILD_CONTEXT }).preview,
      true,
    );
  });

  test("a build with no CONTEXT, such as one on a laptop, counts as the live site", async () => {
    const config = await nextConfigBuiltWith(undefined);
    assert.equal(config.BUILD_CONTEXT, "");
    assert.equal(
      contentOptionsFrom({ BUILD_CONTEXT: config.BUILD_CONTEXT }).preview,
      false,
    );
  });

  test("the site's own content, read as the live site, shows only confirmed credentials", () => {
    // These tests don't set BUILD_CONTEXT, as the live server may not.
    assert.equal(process.env.BUILD_CONTEXT, undefined);
    assert.ok(
      siteContent.credentials().credentials.every(({ confirmed }) => confirmed),
    );
  });
});

/** The `env` next.config.ts gives the build when Netlify's CONTEXT is this. */
async function nextConfigBuiltWith(context: string | undefined) {
  const before = process.env.CONTEXT;
  if (context === undefined) delete process.env.CONTEXT;
  else process.env.CONTEXT = context;
  try {
    // A fresh copy of the file each time, read with this CONTEXT.
    const { default: config } = await import(
      `../../next.config.ts?context=${context}`
    );
    return config.env as Record<string, string>;
  } finally {
    if (before === undefined) delete process.env.CONTEXT;
    else process.env.CONTEXT = before;
  }
}

describe("words that depend on how many instructors there are", () => {
  test("use the one form for one instructor and the several form for more", () => {
    const words = { one: "Your instructor", several: "Your instructors" };

    assert.equal(forHowMany(words, 1), "Your instructor");
    assert.equal(forHowMany(words, 2), "Your instructors");
    assert.equal(forHowMany(words, 5), "Your instructors");
  });

  test("read correctly on About us and class pages with one instructor", () => {
    const content = withFiles({ "content/instructors.yaml": onlySam });
    const count = content.instructors().length;

    assert.equal(
      forHowMany(content.aboutPage().instructors.heading, count),
      "Your instructor",
    );
    const gear = content.subject("gear")!;
    assert.equal(
      forHowMany(
        content.classPage().whoTeaches.aboutLink,
        gear.instructors.length,
      ),
      "More about your instructor",
    );
  });

  test("read correctly on About us and class pages with several instructors", () => {
    const content = withFiles({
      "content/subjects/gear.yaml": subjectFile(
        "Gear",
        ["adults"],
        ["sam", "alex"],
      ),
    });
    const count = content.instructors().length;

    assert.equal(
      forHowMany(content.aboutPage().instructors.heading, count),
      "Your instructors",
    );
    const gear = content.subject("gear")!;
    assert.equal(
      forHowMany(
        content.classPage().whoTeaches.aboutLink,
        gear.instructors.length,
      ),
      "More about your instructors",
    );
  });

  test("must come in both forms", () => {
    const content = withFiles({
      "content/about.yaml": validAbout.replace(
        "    several: Your instructors\n",
        "",
      ),
    });

    assert.throws(() => content.validate(), {
      message: /about\.yaml: "instructors\.heading\.several" is missing\./,
    });
  });
});

describe("the About us page", () => {
  test("has a title, the story's paragraphs and the safety summary", () => {
    assert.deepEqual(contentWith(validFiles).aboutPage(), {
      title: "About us",
      story: [
        "We started the school to share the bay.",
        "Every class ends on the water.",
      ],
      instructors: {
        heading: { one: "Your instructor", several: "Your instructors" },
      },
      safety: {
        heading: "Safety",
        points: [
          "Everyone wears a life jacket on the water.",
          "We cancel when lightning is forecast.",
        ],
      },
    });
  });

  test("the story must be a list of paragraphs", () => {
    const content = withFiles({
      "content/about.yaml": validAbout.replace(
        /^story:\n.*\n.*\n/m,
        "story: We started the school to share the bay.\n",
      ),
    });

    assert.throws(() => content.validate(), {
      message:
        /about\.yaml: "story" must be a list, each item on a line starting with "- "\./,
    });
  });
});

test("no component or layout names an instructor: names come only from instructor content", () => {
  const names = ["content", "tests/fixtures/content"].flatMap((dir) => {
    const { instructors } = parse(
      readFileSync(path.join(dir, "instructors.yaml"), "utf8"),
    ) as { instructors: { name: string }[] };
    // A placeholder such as [INSTRUCTOR NAME] is not anyone's name.
    return instructors
      .map(({ name }) => name)
      .filter((name) => !isPlaceholder(name));
  });
  assert.ok(names.length > 0);

  const code = readdirSync("src", { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .filter((entry) => !entry.name.includes(".test."))
    .map((entry) => path.join(entry.parentPath, entry.name));
  for (const file of code) {
    const text = readFileSync(file, "utf8");
    for (const name of names) {
      assert.ok(!text.includes(name), `${file} names ${name}`);
    }
  }
});
