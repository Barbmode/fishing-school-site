import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { noticeShowing, schoolDate, startOfNextSchoolDay } from "./index.ts";
import {
  contentWith,
  noNotice,
  noticeFile,
  validFiles,
} from "./test-content.ts";

const storm = "Saturday's classes move to Sunday because of the storm.";

/** The notice showing at a moment, from a notice file. */
function noticeAt(file: string, moment: string) {
  const posted = contentWith({ "content/notice.yaml": file }).postedNotice();
  return noticeShowing(posted, new Date(moment));
}

describe("the notice", () => {
  test("shows from before its last day to the end of that day on Tampa Bay", () => {
    const file = noticeFile(storm, "2026-06-30");

    for (const moment of [
      "2026-06-01T09:00:00-04:00",
      "2026-06-30T00:00:00-04:00",
      "2026-06-30T23:59:59-04:00",
    ]) {
      assert.deepEqual(
        noticeAt(file, moment),
        { text: storm, showUntil: "2026-06-30" },
        moment,
      );
    }
  });

  test("is gone from midnight at the end of its last day on Tampa Bay", () => {
    const file = noticeFile(storm, "2026-06-30");

    assert.equal(noticeAt(file, "2026-07-01T00:00:00-04:00"), null);
    assert.equal(noticeAt(file, "2027-01-01T12:00:00-05:00"), null);
  });

  test("goes by the date on Tampa Bay, not the server's", () => {
    const file = noticeFile(storm, "2026-06-30");

    // Already 1 July in UTC, but still 30 June on Tampa Bay.
    assert.ok(noticeAt(file, "2026-07-01T03:30:00Z"));
    // Midnight on Tampa Bay in winter, when the clocks are an hour further back.
    const winter = noticeFile(storm, "2026-12-10");
    assert.ok(noticeAt(winter, "2026-12-11T04:59:59Z"));
    assert.equal(noticeAt(winter, "2026-12-11T05:00:00Z"), null);
  });

  test("there is none when the file has no notice in it", () => {
    assert.equal(noticeAt(noNotice, "2026-06-30T12:00:00-04:00"), null);
  });

  test("placeholders in its text are kept for highlighting", () => {
    const file = noticeFile("Classes at [LOCATION 1] are cancelled.", "2026-06-30");

    assert.equal(
      noticeAt(file, "2026-06-30T12:00:00-04:00")?.text,
      "Classes at [LOCATION 1] are cancelled.",
    );
  });

  describe("a bad notice fails with a plain message naming the file and the field", () => {
    test("a notice with no last day", () => {
      const content = contentWith({
        ...validFiles,
        "content/notice.yaml": `text: ${storm}\n`,
      });

      assert.throws(() => content.validate(), {
        message:
          /notice\.yaml: "showUntil" is missing\. A notice needs the last day it shows, written like 2026-06-30, so it takes itself down after that day\./,
      });
    });

    test("a last day that is not written as a date", () => {
      for (const showUntil of ["June 30", "2026-6-30", "30/06/2026"]) {
        assert.throws(
          () => noticeAt(noticeFile(storm, showUntil), "2026-06-01T12:00:00Z"),
          {
            message:
              /notice\.yaml: "showUntil" must be a date written like 2026-06-30\./,
          },
          showUntil,
        );
      }
    });

    test("a last day written as a number, with no hyphens", () => {
      assert.throws(
        () => noticeAt(noticeFile(storm, "20260630"), "2026-06-01T12:00:00Z"),
        {
          message:
            /notice\.yaml: "showUntil" must be a date written like 2026-06-30\./,
        },
      );
    });

    test("a last day that is not a real date", () => {
      assert.throws(
        () => noticeAt(noticeFile(storm, "2026-02-30"), "2026-02-01T12:00:00Z"),
        { message: /"showUntil" must be a date written like 2026-06-30/ },
      );
    });

    test("a last day with nothing after it", () => {
      assert.throws(
        () => noticeAt(`text: ${storm}\nshowUntil:\n`, "2026-06-01T12:00:00Z"),
        { message: /notice\.yaml: "showUntil" is empty\./ },
      );
    });

    test("a last day with no notice text", () => {
      assert.throws(
        () => noticeAt("showUntil: 2026-06-30\n", "2026-06-01T12:00:00Z"),
        { message: /notice\.yaml: "text" is missing\./ },
      );
    });

    test("a misspelled field", () => {
      assert.throws(
        () =>
          noticeAt(
            `text: ${storm}\nshowUntil: 2026-06-30\nshowUtnil: 2026-07-01\n`,
            "2026-06-01T12:00:00Z",
          ),
        { message: /notice\.yaml: "showUtnil" is not a field this file can have/ },
      );
    });

    test("a missing notice file", () => {
      const withoutNotice = { ...validFiles };
      delete withoutNotice["content/notice.yaml"];

      assert.throws(() => contentWith(withoutNotice).validate(), {
        message: /notice\.yaml: this file is missing\./,
      });
    });
  });
});

describe("days on Tampa Bay", () => {
  test("the date is the date there, whatever the server's time zone", () => {
    assert.equal(schoolDate(new Date("2026-06-30T23:30:00-04:00")), "2026-06-30");
    assert.equal(schoolDate(new Date("2026-07-01T03:30:00Z")), "2026-06-30");
    assert.equal(schoolDate(new Date("2026-07-01T04:00:00Z")), "2026-07-01");
  });

  test("the next day starts at the coming midnight there", () => {
    assert.equal(
      startOfNextSchoolDay(new Date("2026-06-30T09:15:00-04:00")).toISOString(),
      new Date("2026-07-01T00:00:00-04:00").toISOString(),
    );
    assert.equal(
      startOfNextSchoolDay(new Date("2026-06-30T00:00:00-04:00")).toISOString(),
      new Date("2026-07-01T00:00:00-04:00").toISOString(),
    );
  });

  test("the next day starts at midnight on the days the clocks change", () => {
    // Clocks go forward at 2am on 8 March 2026 and back at 2am on 1 November.
    assert.equal(
      startOfNextSchoolDay(new Date("2026-03-07T23:00:00-05:00")).toISOString(),
      new Date("2026-03-08T00:00:00-05:00").toISOString(),
    );
    assert.equal(
      startOfNextSchoolDay(new Date("2026-03-08T01:30:00-05:00")).toISOString(),
      new Date("2026-03-09T00:00:00-04:00").toISOString(),
    );
    assert.equal(
      startOfNextSchoolDay(new Date("2026-11-01T01:30:00-04:00")).toISOString(),
      new Date("2026-11-02T00:00:00-05:00").toISOString(),
    );
  });
});
