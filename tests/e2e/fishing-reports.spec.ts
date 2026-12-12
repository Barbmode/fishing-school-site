import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import { longDate, schoolDate } from "../../src/content/dates.ts";
import { freshReport } from "./fresh-report";
import { beforeBuild, laterSite } from "./servers";

// These tests run against the fixture content in tests/fixtures/content:
//   fishing-reports: the fresh report, dated the day the tests run (see
//     tests/e2e/fresh-report.ts), and the old report, dated 15 January 2000,
//     whose text has a placeholder, headings, a link, a list and a quote.
//   fishing-reports.yaml: the home page shows the newest report for 45 days.
// The later server's clock reads the year 3000, when both are far too old.

const fresh = {
  ...freshReport,
  date: schoolDate(beforeBuild),
};
const old = {
  slug: "fixture-old-report",
  headline: "Fixture old report",
  photo: "Fixture photo for the old report",
  date: "2000-01-15",
  firstLines:
    "Fixture first lines of the old report, with [FISH] in them. Fixture next line of the same paragraph.",
};

const onPhone = (projectName: string) => projectName === "phone";

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error(`${locator} is not on screen`);
  return found;
}

/** Fails unless every one is below the one before. */
async function expectInOrder(locators: Locator[]) {
  const tops = [];
  for (const locator of locators) tops.push((await box(locator)).y);
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  expect(new Set(tops).size).toBe(tops.length);
}

/**
 * Fails if the page is wider than the screen. Measured against the root's
 * clientWidth, not window.innerWidth: a phone zooms out to fit a page that
 * is too wide, so innerWidth grows with it, up to four times the screen.
 */
async function expectNoSidewaysScrolling(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

/** Whether something has a background of its own that differs from what's around it. */
async function isHighlighted(locator: Locator) {
  const [own, around] = await locator.evaluate((element) => [
    getComputedStyle(element).backgroundColor,
    getComputedStyle(element.parentElement!).backgroundColor,
  ]);
  return own !== "rgba(0, 0, 0, 0)" && own !== around;
}

async function expectPassesAxe(page: Page, selector: string) {
  const results = await new AxeBuilder({ page })
    .include(selector)
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

/**
 * Fails unless a listed report shows its photo slot beside its date,
 * headline (linking to its page) and first lines.
 */
async function expectSummary(
  summary: Locator,
  report: typeof fresh | typeof old,
) {
  const photo = summary.getByRole("img", {
    name: `Photo to come: ${report.photo}`,
  });
  const date = summary.locator("time");
  const headline = summary.getByRole("link", { name: report.headline });

  await expect(photo).toBeVisible();
  await expect(date).toHaveText(longDate(report.date));
  await expect(date).toHaveAttribute("datetime", report.date);
  await expect(headline).toHaveAttribute(
    "href",
    `/fishing-reports/${report.slug}`,
  );
  await expect(summary).toContainText(report.firstLines);

  const photoBox = await box(photo);
  for (const words of [date, headline]) {
    expect((await box(words)).x).toBeGreaterThanOrEqual(
      photoBox.x + photoBox.width,
    );
  }
  await expectInOrder([date, headline, summary.getByText(report.firstLines)]);
}

test.describe("the fishing reports page", () => {
  function main(page: Page) {
    return page.getByRole("main");
  }

  function summaries(page: Page) {
    return main(page).getByRole("listitem");
  }

  test.beforeEach(async ({ page }) => {
    await page.goto("/fishing-reports");
  });

  test("starts with its title and intro, then every report, newest first", async ({
    page,
  }) => {
    await expect(page).toHaveTitle(
      "Fixture fishing reports | Fixture Fishing School",
    );
    const title = main(page).getByRole("heading", { level: 1 });
    await expect(title).toHaveText("Fixture fishing reports");
    await expect(main(page).getByRole("heading", { level: 2 })).toHaveText([
      fresh.headline,
      old.headline,
    ]);

    await expectInOrder([
      title,
      main(page).getByText("Fixture line about the fishing reports."),
      summaries(page).first(),
    ]);
  });

  test("shows each report's photo beside its date, headline and first lines, and only its first lines", async ({
    page,
  }, testInfo) => {
    await expectSummary(summaries(page).nth(0), fresh);
    await expectSummary(summaries(page).nth(1), old);
    await expect(main(page)).not.toContainText(fresh.more);
    await expect(main(page)).not.toContainText(
      "Fixture heading in the old report",
    );
    if (onPhone(testInfo.project.name)) await expectNoSidewaysScrolling(page);
  });

  test("highlights a placeholder in a report's first lines", async ({
    page,
  }) => {
    expect(
      await isHighlighted(
        summaries(page).nth(1).locator("mark", { hasText: "[FISH]" }),
      ),
    ).toBe(true);
  });

  test("a report's headline opens its page", async ({ page }) => {
    await main(page).getByRole("link", { name: old.headline }).click();
    await expect(page).toHaveURL(`/fishing-reports/${old.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      old.headline,
    );
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, "main");
  });
});

test.describe("a fishing report's page", () => {
  function main(page: Page) {
    return page.getByRole("main");
  }

  test.describe("for the old report", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/fishing-reports/${old.slug}`);
    });

    test("starts with a back link to every report, then its date, headline and photo, then the report", async ({
      page,
    }) => {
      await expect(page).toHaveTitle(
        `${old.headline} | Fixture Fishing School`,
      );

      const back = main(page).getByRole("link", {
        name: "Fixture all fishing reports",
      });
      const date = main(page).locator("time");
      const headline = main(page).getByRole("heading", { level: 1 });
      const photo = main(page).getByRole("img", {
        name: `Photo to come: ${old.photo}`,
      });
      const text = main(page).getByText(/^Fixture first lines of the old report/);

      await expect(back).toHaveAttribute("href", "/fishing-reports");
      await expect(date).toHaveText("January 15, 2000");
      await expect(date).toHaveAttribute("datetime", old.date);
      await expect(headline).toHaveText(old.headline);
      await expectInOrder([back, date, headline, photo, text]);
    });

    test("shows the report's text with its headings, bold and italic words, link, list and quote", async ({
      page,
    }) => {
      // Its "#" heading is the page's first heading under the headline, and
      // its "###" heading the next level down, with none skipped.
      await expect(main(page).getByRole("heading", { level: 2 })).toHaveText(
        "Fixture heading in the old report",
      );
      await expect(main(page).getByRole("heading", { level: 3 })).toHaveText(
        "Fixture smaller heading in the old report",
      );
      await expect(main(page).locator("strong")).toHaveText(
        "fixture bold words",
      );
      await expect(main(page).locator("em")).toHaveText("fixture italic words");
      await expect(
        main(page).getByRole("link", { name: "a fixture link to the fishing class" }),
      ).toHaveAttribute("href", "/classes/fishing");
      await expect(main(page).getByRole("listitem")).toHaveText([
        "Fixture list item one",
        "Fixture list item two",
      ]);
      await expect(main(page).locator("blockquote")).toHaveText(
        "Fixture quote from a student.",
      );
      expect(
        await isHighlighted(main(page).locator("mark", { hasText: "[FISH]" })),
      ).toBe(true);
    });

    test("a link in the report opens its page", async ({ page }) => {
      await main(page)
        .getByRole("link", { name: "a fixture link to the fishing class" })
        .click();
      await expect(page).toHaveURL("/classes/fishing");
    });

    test("the back link leads to every report", async ({ page }) => {
      await main(page)
        .getByRole("link", { name: "Fixture all fishing reports" })
        .click();
      await expect(page).toHaveURL("/fishing-reports");
    });

    test("fits the screen", async ({ page }) => {
      await expectNoSidewaysScrolling(page);
    });

    test("passes the automated accessibility scan", async ({ page }) => {
      await expectPassesAxe(page, "main");
    });
  });

  test("for the fresh report shows its whole text", async ({ page }) => {
    await page.goto(`/fishing-reports/${fresh.slug}`);

    await expect(main(page).getByRole("heading", { level: 1 })).toHaveText(
      fresh.headline,
    );
    await expect(main(page).locator("time")).toHaveText(longDate(fresh.date));
    await expect(main(page)).toContainText(fresh.firstLines);
    await expect(main(page)).toContainText(fresh.more);
  });

  test("a report that doesn't exist shows the not-found page", async ({
    page,
  }) => {
    const response = await page.goto("/fishing-reports/no-such-report");

    expect(response?.status()).toBe(404);
    await expect(main(page).getByRole("heading", { level: 1 })).toHaveText(
      "Fixture heading for a missing page",
    );
  });
});

function teaser(page: Page) {
  return page.getByRole("region", { name: "Fixture fishing report" });
}

function whosTeaching(page: Page) {
  return page.getByRole("region", { name: "Fixture who's teaching" });
}

/** A section's heading, which is as wide as the section's column. */
function headingOf(section: Locator) {
  return section.getByRole("heading", { level: 2 });
}

test.describe("the home page's fishing report, while the newest report is recent", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("shows the newest report's photo, date, headline and first lines, and a link to every report", async ({
    page,
  }) => {
    await expect(headingOf(teaser(page))).toHaveText("Fixture fishing report");
    await expectSummary(teaser(page), fresh);
    await expect(teaser(page)).not.toContainText(fresh.more);
    await expect(teaser(page)).not.toContainText(old.headline);

    const link = teaser(page).getByRole("link", {
      name: "Fixture see every fishing report",
    });
    await expect(link).toHaveAttribute("href", "/fishing-reports");
    await link.click();
    await expect(page).toHaveURL("/fishing-reports");
  });

  test("the headline opens the report's page", async ({ page }) => {
    await teaser(page).getByRole("link", { name: fresh.headline }).click();
    await expect(page).toHaveURL(`/fishing-reports/${fresh.slug}`);
  });

  test('shares a row with "Who\'s teaching" on desktop, and comes after it on a phone, before "Where we meet"', async ({
    page,
  }, testInfo) => {
    const teaching = await box(whosTeaching(page));
    const report = await box(teaser(page));

    if (onPhone(testInfo.project.name)) {
      expect(report.y).toBeGreaterThanOrEqual(teaching.y + teaching.height);
      await expectNoSidewaysScrolling(page);
    } else {
      expect(report.y).toBe(teaching.y);
      expect(report.x).toBeGreaterThanOrEqual(teaching.x + teaching.width);
    }
    const whereWeMeet = await box(
      page.getByRole("region", { name: "Fixture where we meet" }),
    );
    expect(whereWeMeet.y).toBeGreaterThanOrEqual(report.y + report.height);
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, '[aria-labelledby="fishing-report"]');
  });
});

test.describe("the home page once the newest report is too old, with no new build", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${laterSite}/`);
  });

  test("leaves the fishing report out", async ({ page }) => {
    await expect(whosTeaching(page)).toBeVisible();
    await expect(teaser(page)).toHaveCount(0);
    await expect(page.getByRole("main")).not.toContainText(
      "Fixture fishing report",
    );
    await expect(page.getByRole("main")).not.toContainText(fresh.headline);
  });

  test('gives "Who\'s teaching" the whole row', async ({ page }, testInfo) => {
    // As wide as "Where we meet", which always has a row of its own.
    const teaching = await box(headingOf(whosTeaching(page)));
    const whereWeMeet = await box(
      headingOf(page.getByRole("region", { name: "Fixture where we meet" })),
    );
    expect(teaching.x).toBeCloseTo(whereWeMeet.x, 0);
    expect(teaching.width).toBeCloseTo(whereWeMeet.width, 0);
    if (onPhone(testInfo.project.name)) await expectNoSidewaysScrolling(page);
  });

  test("still lists every report on the fishing reports page", async ({
    page,
  }) => {
    await page.goto(`${laterSite}/fishing-reports`);

    await expect(
      page.getByRole("main").getByRole("heading", { level: 2 }),
    ).toHaveText([fresh.headline, old.headline]);
  });
});

test.describe("a report with a word too long for the space beside its photo", () => {
  // No fixture report has one, as every other test would have to fit around
  // it, so these put one in the page's headline and first lines once it loads.
  const longWord = "Mangrovesnook".repeat(12);

  for (const [where, path, summary] of [
    [
      "the fishing reports page",
      "/fishing-reports",
      (page: Page) => page.getByRole("main").getByRole("listitem").first(),
    ],
    ["the home page", "/", teaser],
  ] as const) {
    test(`on ${where}, breaks it to fit, with no sideways scrolling`, async ({
      page,
    }) => {
      await page.goto(path);
      await summary(page)
        .getByRole("link", { name: fresh.headline })
        .evaluate((link, word) => {
          link.textContent = word;
        }, longWord);
      await summary(page)
        .getByText(fresh.firstLines)
        .evaluate((lines, word) => {
          lines.textContent = word;
        }, longWord);

      await expect(
        summary(page).getByRole("link", { name: longWord }),
      ).toBeVisible();
      await expect(summary(page)).not.toContainText(fresh.firstLines);
      await expectNoSidewaysScrolling(page);
    });
  }
});

test('"Who\'s teaching" takes half the row beside a recent report on desktop', async ({
  page,
}, testInfo) => {
  test.skip(onPhone(testInfo.project.name), "Desktop only: on a phone every section has its own row");
  await page.goto("/");

  const teaching = await box(headingOf(whosTeaching(page)));
  const whereWeMeet = await box(
    headingOf(page.getByRole("region", { name: "Fixture where we meet" })),
  );
  expect(teaching.width).toBeLessThan(whereWeMeet.width / 2);
});

test("Fishing reports is in the menu and the footer", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  if (onPhone(testInfo.project.name)) {
    await page.getByRole("button", { name: "Menu" }).click();
  }

  for (const nav of ["Main", "Footer"]) {
    await expect(
      page
        .getByRole("navigation", { name: nav })
        .getByRole("link", { name: "Fishing reports" }),
    ).toHaveAttribute("href", "/fishing-reports");
  }
});
