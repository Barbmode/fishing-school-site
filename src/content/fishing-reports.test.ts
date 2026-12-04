import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { daysOld, longDate } from "./dates.ts";
import { fishingReportShowing, type FishingReport } from "./index.ts";
import {
  contentWith,
  reportFile,
  validFiles,
  validFishingReportsWords,
} from "./test-content.ts";

/** Valid content with these fishing report files added, by name. */
function withReports(reports: Readonly<Record<string, string>>) {
  return contentWith({
    ...validFiles,
    ...Object.fromEntries(
      Object.entries(reports).map(([name, text]) => [
        `content/fishing-reports/${name}`,
        text,
      ]),
    ),
  });
}

const redfish = reportFile(
  "2026-06-02",
  "Redfish on the flats",
  `The redfish were tailing at dawn,
right where we hoped.

They took cut bait.
`,
);
const snook = reportFile("2026-06-20", "Snook at the bridge", "Snook all morning.\n");
const trout = reportFile("2026-05-11", "Trout in the grass", "Trout on the grass flats.\n");

/** Each report's slug and date, in the order given. */
function slugsAndDates(reports: FishingReport[]) {
  return reports.map(({ slug, date }) => `${slug} ${date}`);
}

describe("fishing reports", () => {
  test("load newest first, each with its file's name, date, headline and photo", () => {
    const reports = withReports({
      "redfish-on-the-flats.md": redfish,
      "snook-at-the-bridge.md": snook,
      "trout-in-the-grass.md": trout,
    }).fishingReports();

    assert.deepEqual(slugsAndDates(reports), [
      "snook-at-the-bridge 2026-06-20",
      "redfish-on-the-flats 2026-06-02",
      "trout-in-the-grass 2026-05-11",
    ]);
    const { headline, photo } = reports[1];
    assert.deepEqual(
      { headline, photo },
      {
        headline: "Redfish on the flats",
        photo: {
          description: "A photo for Redfish on the flats",
          aspectRatio: { width: 4, height: 3 },
        },
      },
    );
  });

  test("from the same day are in order of their file names", () => {
    const reports = withReports({
      "b-second.md": reportFile("2026-06-02", "Second", "Text.\n"),
      "a-first.md": reportFile("2026-06-02", "First", "Text.\n"),
    }).fishingReports();

    assert.deepEqual(slugsAndDates(reports), [
      "a-first 2026-06-02",
      "b-second 2026-06-02",
    ]);
  });

  test("have their first paragraph as their first lines, as one line", () => {
    const [report] = withReports({
      "redfish-on-the-flats.md": redfish,
    }).fishingReports();

    assert.equal(
      report.firstLines,
      "The redfish were tailing at dawn, right where we hoped.",
    );
  });

  test("starting with a heading, have the paragraph after it as their first lines", () => {
    const [report] = withReports({
      "redfish.md": reportFile(
        "2026-06-02",
        "Redfish",
        "## At dawn\n\nTailing **redfish** by the [ramp](/where-we-meet).\n",
      ),
    }).fishingReports();

    assert.equal(report.firstLines, "Tailing redfish by the ramp.");
  });

  test("keep their text's paragraphs, headings, lists, quotes, bold and italic words and links for the page to draw", () => {
    const [report] = withReports({
      "redfish.md": reportFile(
        "2026-06-02",
        "Redfish",
        `First, with *italic* and **bold** words.

## What worked

- Cut bait
- A [map of the flats](https://example.com/flats)

> Best morning of the year.

---

Email [us](mailto:hello@example.com), call [us](tel:+18135550100) or see [our levels](/levels#level-2).
`,
      ),
    }).fishingReports();

    assert.deepEqual(
      report.body.children.map(({ type }) => type),
      ["paragraph", "heading", "list", "blockquote", "thematicBreak", "paragraph"],
    );
  });

  test("keep placeholders in their text, so the page can highlight them", () => {
    const [report] = withReports({
      "redfish.md": reportFile("2026-06-02", "Redfish", "We caught [FISH] by [PLACE].\n"),
    }).fishingReports();

    assert.equal(report.firstLines, "We caught [FISH] by [PLACE].");
  });

  test("are none when the folder is missing, or has nothing but hidden files", () => {
    assert.deepEqual(contentWith(validFiles).fishingReports(), []);
    const content = withReports({ ".gitkeep": "", ".DS_Store": "x" });
    assert.deepEqual(content.fishingReports(), []);
    assert.doesNotThrow(() => content.validate());
  });

  test("each have a page, found by the file's name", () => {
    const content = withReports({ "redfish-on-the-flats.md": redfish });

    assert.equal(
      content.fishingReport("redfish-on-the-flats")?.headline,
      "Redfish on the flats",
    );
    assert.equal(content.fishingReport("tarpon"), undefined);
  });

  test("come with the words for their pages and the home page, and how many days the home page shows the newest", () => {
    assert.deepEqual(contentWith(validFiles).fishingReportsPage(), {
      title: "Fishing reports",
      intro: "What we've seen on the water.",
      noReports: "No fishing reports yet.",
      backLink: "All fishing reports",
      home: {
        heading: "Fishing report",
        link: "All fishing reports",
        showForDays: 45,
      },
    });
  });

  test("placeholders in a report are in the placeholder list, with its file", () => {
    const found = withReports({
      "redfish.md": reportFile("2026-06-02", "Redfish", "We caught [FISH].\n").replace(
        "headline: Redfish",
        'headline: "[HEADLINE]"',
      ),
    })
      .placeholders()
      .filter(({ file }) => file.endsWith("redfish.md"));

    assert.deepEqual(
      found.map(({ field, placeholder }) => ({ field, placeholder })),
      [
        { field: "headline", placeholder: "[HEADLINE]" },
        { field: "body", placeholder: "[FISH]" },
      ],
    );
  });

  describe("bad reports fail with a plain message naming the file and the field", () => {
    /** The problems the content check finds with these report files. */
    function problemsWith(reports: Readonly<Record<string, string>>) {
      const content = withReports(reports);
      assert.throws(() => content.validate());
      try {
        content.validate();
      } catch (error) {
        return (error as Error).message;
      }
      return "";
    }

    test("no date", () => {
      assert.match(
        problemsWith({
          "redfish.md": redfish.replace("date: 2026-06-02\n", ""),
        }),
        /fishing-reports\/redfish\.md: "date" is missing\. Give the day the report was written, like 2026-06-30, so the newest report comes first\./,
      );
    });

    test("a date that isn't a real day", () => {
      assert.match(
        problemsWith({
          "redfish.md": redfish.replace("2026-06-02", "2026-06-31"),
        }),
        /fishing-reports\/redfish\.md: "date" must be a date written like 2026-06-30\./,
      );
    });

    test("no headline", () => {
      assert.match(
        problemsWith({
          "redfish.md": redfish.replace("headline: Redfish on the flats\n", ""),
        }),
        /fishing-reports\/redfish\.md: "headline" is missing\./,
      );
    });

    test("a photo that doesn't exist", () => {
      assert.match(
        problemsWith({
          "redfish.md": redfish.replace(
            '  aspectRatio: "4:3"\n',
            '  aspectRatio: "4:3"\n  src: /photos/redfish.jpg\n',
          ),
        }),
        /fishing-reports\/redfish\.md: "photo\.src" points at \/photos\/redfish\.jpg, but there is no such file in the public folder\./,
      );
    });

    test("a field a report can't have", () => {
      assert.match(
        problemsWith({
          "redfish.md": redfish.replace("headline:", "author: Sam\nheadline:"),
        }),
        /fishing-reports\/redfish\.md: "author" is not a field this file can have \(check the spelling\)\./,
      );
    });

    test("a placeholder without quotes", () => {
      assert.match(
        problemsWith({
          "redfish.md": redfish.replace(
            "headline: Redfish on the flats",
            "headline: [HEADLINE]",
          ),
        }),
        /fishing-reports\/redfish\.md: "headline" has \[HEADLINE\] without quotes\./,
      );
    });

    test("no date, headline and photo at the top", () => {
      assert.match(
        problemsWith({ "redfish.md": "Redfish all morning.\n" }),
        /fishing-reports\/redfish\.md: must start with its date, headline and photo between two "---" lines, like the example in \S*content\/fishing-reports\.yaml\./,
      );
    });

    test("no text", () => {
      assert.match(
        problemsWith({
          "redfish.md": reportFile("2026-06-02", "Redfish", "\n   \n"),
        }),
        /fishing-reports\/redfish\.md: "body" is empty\. Write the report below the second "---" line\./,
      );
    });

    test("HTML in the text, giving the file's own line", () => {
      assert.match(
        problemsWith({
          "redfish.md": reportFile(
            "2026-06-02",
            "Redfish",
            'One paragraph.\n\n<iframe src="https://example.com"></iframe>\n',
          ),
        }),
        // Lines 1 to 7 are the date, headline and photo between the "---" lines.
        /fishing-reports\/redfish\.md: "body" has HTML in it \("<iframe src="https:\/\/example\.com"><\/iframe>"\), which the site doesn't show\. Write it as plain text instead on line 10\./,
      );
    });

    test("a picture in the text", () => {
      assert.match(
        problemsWith({
          "redfish.md": reportFile(
            "2026-06-02",
            "Redfish",
            "Look: ![a redfish](/photos/redfish.jpg)\n",
          ),
        }),
        /fishing-reports\/redfish\.md: "body" has a picture in it, which the site doesn't show in text\. Take it out; a page's photo is set separately on line 8\./,
      );
    });

    test("text set out as code", () => {
      assert.match(
        problemsWith({
          "redfish.md": reportFile(
            "2026-06-02",
            "Redfish",
            "One paragraph.\n\n    indented by four spaces\n",
          ),
        }),
        /fishing-reports\/redfish\.md: "body" has text set out as code .* on line 10\./,
      );
    });

    for (const url of ["http://example.com", "javascript:alert(1)", "example.com"]) {
      test(`a link to ${url}`, () => {
        assert.match(
          problemsWith({
            "redfish.md": reportFile(
              "2026-06-02",
              "Redfish",
              `See [this](${url}).\n`,
            ),
          }),
          /fishing-reports\/redfish\.md: "body" has a link to ".*" on line 8\. A link must go to a web address starting with "https:\/\/", an email address starting with "mailto:", a phone number starting with "tel:", or a page on this site starting with "\/"\./,
        );
      });
    }

    for (const name of ["redfish.markdown", "redfish.MD", "redfish.txt", "redfish.jpg"]) {
      test(`a file named ${name}`, () => {
        assert.match(
          problemsWith({ [name]: redfish }),
          new RegExp(
            `fishing-reports/${name.replace(".", "\\.")}: is not a fishing report, so it would not show on the site\\. A report is a Markdown file whose name ends in "\\.md", like redfish-on-the-flats\\.md\\. Photos go in the public/photos folder\\.`,
          ),
        );
      });
    }

    for (const name of ["Redfish.md", "redfish on the flats.md", "redfish_flats.md"]) {
      test(`a file named "${name}"`, () => {
        assert.match(
          problemsWith({ [name]: redfish }),
          /: has a name that isn't small letters, numbers and hyphens\. Rename it like redfish-on-the-flats\.md; the name is the report's web address\./,
        );
      });
    }

    test("a folder of reports inside the reports folder", () => {
      assert.match(
        problemsWith({ "2026/redfish.md": redfish }),
        /fishing-reports\/2026: is a folder, but fishing reports go straight in \S*content\/fishing-reports, so it would not show on the site\./,
      );
    });

    test("every bad report is told at once", () => {
      const message = problemsWith({
        "redfish.md": redfish.replace("date: 2026-06-02\n", ""),
        "snook.md": snook.replace("headline: Snook at the bridge\n", ""),
        "trout.md": trout,
      });

      assert.match(message, /redfish\.md: "date" is missing/);
      assert.match(message, /snook\.md: "headline" is missing/);
      assert.doesNotMatch(message, /trout\.md/);
    });
  });

  describe("their words fail with a plain message naming the file and the field", () => {
    test("a number of days that isn't a whole number", () => {
      const content = contentWith({
        ...validFiles,
        "content/fishing-reports.yaml": validFishingReportsWords.replace(
          "showForDays: 45",
          "showForDays: 1.5",
        ),
      });

      assert.throws(() => content.validate(), {
        message:
          /fishing-reports\.yaml: "home\.showForDays" must be a whole number of days, such as 45\./,
      });
    });

    test("a missing words file", () => {
      const withoutWords = { ...validFiles };
      delete withoutWords["content/fishing-reports.yaml"];

      assert.throws(() => contentWith(withoutWords).validate(), {
        message: /fishing-reports\.yaml: this file is missing\./,
      });
    });
  });
});

describe("the newest fishing report on the home page", () => {
  /** The newest report the home page shows at a moment, by headline, or null. */
  function shownAt(
    reports: Readonly<Record<string, string>>,
    moment: string,
    showForDays?: number,
  ) {
    const content = withReports(reports);
    const [newest] = content.fishingReports();
    const days = showForDays ?? content.fishingReportsPage().home.showForDays;
    return (
      fishingReportShowing(newest ?? null, new Date(moment), days)?.headline ??
      null
    );
  }

  const both = { "redfish.md": redfish, "trout.md": trout };

  test("shows on the day it is dated", () => {
    assert.equal(shownAt(both, "2026-06-02T09:00:00-04:00"), "Redfish on the flats");
  });

  test("shows until it is 45 days old, to the end of that day on Tampa Bay", () => {
    // 2 June plus 45 days is 17 July.
    assert.equal(shownAt(both, "2026-07-17T23:59:59-04:00"), "Redfish on the flats");
  });

  test("is gone from the next midnight on Tampa Bay, and no older report shows in its place", () => {
    assert.equal(shownAt(both, "2026-07-18T00:00:00-04:00"), null);
    assert.equal(shownAt(both, "2027-01-01T12:00:00-05:00"), null);
  });

  test("goes by the date on Tampa Bay, not the server's", () => {
    // Already 18 July in UTC, but still 17 July on Tampa Bay.
    assert.equal(shownAt(both, "2026-07-18T03:30:00Z"), "Redfish on the flats");
    assert.equal(shownAt(both, "2026-07-18T04:00:00Z"), null);
  });

  test("goes by the number of days in the words file", () => {
    assert.equal(shownAt(both, "2026-06-03T09:00:00-04:00", 1), "Redfish on the flats");
    assert.equal(shownAt(both, "2026-06-04T09:00:00-04:00", 1), null);
    assert.equal(shownAt(both, "2026-06-02T23:00:00-04:00", 0), "Redfish on the flats");
    assert.equal(shownAt(both, "2026-06-03T00:00:00-04:00", 0), null);
  });

  test("there is none while there are no reports", () => {
    assert.equal(shownAt({}, "2026-06-02T09:00:00-04:00"), null);
  });
});

describe("report dates", () => {
  test("read like June 2, 2026", () => {
    assert.equal(longDate("2026-06-02"), "June 2, 2026");
    assert.equal(longDate("2000-01-15"), "January 15, 2000");
  });

  test("are counted in whole days on Tampa Bay's calendar, across a change of the clocks", () => {
    assert.equal(daysOld("2026-03-07", new Date("2026-03-07T23:00:00-05:00")), 0);
    // The clocks go forward on 8 March 2026.
    assert.equal(daysOld("2026-03-07", new Date("2026-03-09T00:30:00-04:00")), 2);
    assert.equal(daysOld("2026-06-02", new Date("2026-06-01T12:00:00-04:00")), -1);
  });
});
