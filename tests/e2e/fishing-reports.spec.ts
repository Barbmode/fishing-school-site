import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import { longDate, schoolDate } from "../../src/content/dates.ts";
import { freshReport } from "./fresh-report";
import { beforeBuild, laterSite, oneReportSite } from "./servers";

// These tests run against the fixture content in tests/fixtures/content:
//   fishing-reports: the fresh report, dated the day the tests run (see
//     tests/e2e/fresh-report.ts); the old report, dated 15 January 2000,
//     whose text has a placeholder, headings, a link, a list and a quote;
//     and the older and oldest reports, a week and two weeks before it.
//   fishing-reports.yaml: the home page shows reports while the newest is
//     no more than 45 days old.
// The later server's clock reads the year 3000, when all are far too old.
// Some run against a build of it with only the fresh report, with its photo
// (see tests/e2e/serve-switches-flipped.ts).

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
const older = {
  slug: "fixture-older-report",
  headline: "Fixture older report",
  photo: "Fixture photo for the older report",
  date: "2000-01-08",
  firstLines: "Fixture first lines of the older report.",
};
const oldest = {
  slug: "fixture-oldest-report",
  headline: "Fixture oldest report",
  photo: "Fixture photo for the oldest report",
  date: "2000-01-01",
  firstLines: "Fixture first lines of the oldest report.",
};

/** Every fixture report, newest first. */
const everyReport = [fresh, old, older, oldest];

type Report = (typeof everyReport)[number];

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
async function expectSummary(summary: Locator, report: Report) {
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
    await expect(main(page).getByRole("heading", { level: 2 })).toHaveText(
      everyReport.map(({ headline }) => headline),
    );

    await expectInOrder([
      title,
      main(page).getByText("Fixture line about the fishing reports."),
      summaries(page).first(),
    ]);
  });

  test("shows each report's photo beside its date, headline and first lines, and only its first lines", async ({
    page,
  }, testInfo) => {
    for (const [index, report] of everyReport.entries()) {
      await expectSummary(summaries(page).nth(index), report);
    }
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

/** The section's photo cards, newest first. */
function cards(page: Page) {
  return teaser(page).getByRole("listitem");
}

function levels(page: Page) {
  return page.getByRole("region", { name: "Fixture levels", exact: true });
}

/** The section that closes the home page: the common questions, and the box beside them. */
function closingSection(page: Page) {
  return page.getByRole("region", { name: "Fixture common questions" });
}

/** A section's heading, which is as wide as the section's column. */
function headingOf(section: Locator) {
  return section.getByRole("heading", { level: 2 });
}

/**
 * Fails unless a card shows the report's photo, its date, and its headline
 * linking to its page, in that order.
 */
async function expectCard(card: Locator, report: Report, photoName: string) {
  const photo = card.getByRole("img", { name: photoName, exact: true });
  const date = card.locator("time");
  const headline = card.getByRole("link", { name: report.headline });

  await expect(photo).toBeVisible();
  await expect(date).toHaveText(longDate(report.date));
  await expect(date).toHaveAttribute("datetime", report.date);
  await expect(headline).toHaveAttribute(
    "href",
    `/fishing-reports/${report.slug}`,
  );
  await expectInOrder([photo, date, headline]);
}

test.describe("the home page's fishing reports, while the newest report is recent", () => {
  /** The three newest reports, which the cards show. */
  const shown = everyReport.slice(0, 3);

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("shows the three newest reports as photo cards, newest first, and a link to every report", async ({
    page,
  }) => {
    await expect(headingOf(teaser(page))).toHaveText("Fixture fishing report");
    await expect(teaser(page).getByRole("heading", { level: 3 })).toHaveText(
      shown.map(({ headline }) => headline),
    );
    await expect(cards(page)).toHaveCount(shown.length);
    for (const [index, report] of shown.entries()) {
      await expectCard(cards(page).nth(index), report, `Photo to come: ${report.photo}`);
    }
    await expect(teaser(page)).not.toContainText(oldest.headline);

    const link = teaser(page).getByRole("link", {
      name: "Fixture see every fishing report",
    });
    await expect(link).toHaveAttribute("href", "/fishing-reports");
    await link.click();
    await expect(page).toHaveURL("/fishing-reports");
  });

  test("the newest card shows the report's first lines, and only those", async ({
    page,
  }) => {
    await expect(cards(page).first()).toContainText(fresh.firstLines);
    await expect(teaser(page)).not.toContainText(fresh.more);
  });

  test("the headline opens the report's page", async ({ page }) => {
    await teaser(page).getByRole("link", { name: fresh.headline }).click();
    await expect(page).toHaveURL(`/fishing-reports/${fresh.slug}`);
  });

  test("tapping a card's photo opens its report too", async ({ page }) => {
    const photo = cards(page).nth(1).getByRole("img");
    await photo.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await box(photo);

    // A real tap on the photo, not on the link: the link is stretched over it.
    await page.mouse.click(x + width / 2, y + height / 2);
    await expect(page).toHaveURL(`/fishing-reports/${old.slug}`);
  });

  test("the newest card is the largest: on desktop with the others beside it, one under the other; on a phone above them, side by side", async ({
    page,
  }, testInfo) => {
    const found = [];
    for (let index = 0; index < shown.length; index++) {
      found.push({
        card: await box(cards(page).nth(index)),
        photo: await box(cards(page).nth(index).getByRole("img")),
      });
    }
    const [first, ...rest] = found;
    for (const { photo } of rest) {
      expect(first.photo.width).toBeGreaterThan(photo.width * 1.5);
    }

    if (onPhone(testInfo.project.name)) {
      // The newest across the section, then the others under it, in a row.
      const width = (await box(teaser(page).getByRole("list"))).width;
      expect(Math.abs(first.card.width - width)).toBeLessThanOrEqual(1);
      for (const { card } of rest) {
        expect(card.y).toBeGreaterThanOrEqual(first.card.y + first.card.height);
        expect(card.y).toBe(rest[0].card.y);
      }
      expect(rest[1].card.x).toBeGreaterThanOrEqual(
        rest[0].card.x + rest[0].card.width,
      );
      await expectNoSidewaysScrolling(page);
    } else {
      // The newest on the left, the others in a column to its right.
      for (const { card } of rest) {
        expect(card.x).toBeGreaterThanOrEqual(first.card.x + first.card.width);
      }
      expect(rest[0].card.y).toBe(first.card.y);
      expect(rest[1].card.y).toBeGreaterThanOrEqual(
        rest[0].card.y + rest[0].card.height,
      );
    }
  });

  test("has a row of its own, after Levels and before the closing section", async ({
    page,
  }, testInfo) => {
    const above = await box(levels(page));
    const report = await box(teaser(page));
    expect(report.y).toBeGreaterThanOrEqual(above.y + above.height);
    const below = await box(closingSection(page));
    expect(below.y).toBeGreaterThanOrEqual(report.y + report.height);
    if (onPhone(testInfo.project.name)) await expectNoSidewaysScrolling(page);
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, '[aria-labelledby="fishing-report"]');
  });
});

test.describe("the home page's fishing reports, with one report", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${oneReportSite}/`);
  });

  test("shows it as one card, with its photo", async ({ page }) => {
    await expect(cards(page)).toHaveCount(1);
    await expectCard(cards(page).first(), fresh, fresh.photo);
    await expect(cards(page).first()).toContainText(fresh.firstLines);

    const photo = cards(page).first().getByRole("img");
    await photo.scrollIntoViewIfNeeded();
    await expect
      .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  });

  for (const [size, viewport] of [
    ["at this size", null],
    // Just wider than --breakpoint-desktop (60rem), where the page is
    // narrower than its widest.
    ["just past the desktop breakpoint", { width: 976, height: 800 }],
  ] as const) {
    test(`its photo asks for a file that fits where it is shown, ${size}`, async ({
      page,
    }, testInfo) => {
      if (viewport) {
        test.skip(onPhone(testInfo.project.name), "desktop layout");
        await page.setViewportSize(viewport);
        await page.reload();
      }
      const photo = cards(page).first().getByRole("img");
      await photo.scrollIntoViewIfNeeded();
      await expect
        .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
      const { shown, asked } = await photo.evaluate((img: HTMLImageElement) => ({
        // Screen pixels across the photo.
        shown: img.getBoundingClientRect().width * devicePixelRatio,
        // The width of the file it loaded, from the sizes the site offers.
        asked: Number(new URL(img.currentSrc).searchParams.get("w")),
      }));
      // On a sharp screen the browser may take the next smaller file, if it is close.
      expect(asked).toBeGreaterThanOrEqual(shown * 0.7);
      expect(asked).toBeLessThanOrEqual(shown * 2);
    });
  }

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, '[aria-labelledby="fishing-report"]');
  });
});

test.describe("the home page once the newest report is too old, with no new build", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${laterSite}/`);
  });

  test("leaves the fishing reports out", async ({ page }) => {
    await expect(levels(page)).toBeVisible();
    await expect(teaser(page)).toHaveCount(0);
    await expect(page.getByRole("main")).not.toContainText(
      "Fixture fishing report",
    );
    for (const { headline } of everyReport) {
      await expect(page.getByRole("main")).not.toContainText(headline);
    }
  });

  test("leaves no empty space where they were: the closing section follows Levels", async ({
    page,
  }, testInfo) => {
    const above = await box(levels(page));
    expect((await box(closingSection(page))).y).toBeCloseTo(
      above.y + above.height,
      0,
    );
    if (onPhone(testInfo.project.name)) await expectNoSidewaysScrolling(page);
  });

  test("still lists every report on the fishing reports page", async ({
    page,
  }) => {
    await page.goto(`${laterSite}/fishing-reports`);

    await expect(
      page.getByRole("main").getByRole("heading", { level: 2 }),
    ).toHaveText(everyReport.map(({ headline }) => headline));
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
    ["the home page", "/", (page: Page) => cards(page).first()],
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
