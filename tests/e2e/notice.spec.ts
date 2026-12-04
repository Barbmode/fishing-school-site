import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { schoolDate, startOfNextSchoolDay } from "../../src/content/dates.ts";
import { beforeBuild, laterSite } from "./servers";

// The fixture notice in tests/fixtures/content/notice.yaml. Its last day is
// 31 December 2999: still to come on the main server, and over on the server
// whose clock reads a later day.
const noticeText = "Fixture notice that classes move to [NEW DATE].";

/** Every page the site has so far, plus an unknown URL that shows the not-found page. */
const everyPage = [
  "/",
  "/classes",
  "/classes/adults",
  "/classes/families",
  "/classes/kids",
  "/classes/fishing",
  "/about",
  "/questions",
  "/levels",
  "/where-we-meet",
  "/fishing-reports",
  "/fishing-reports/fixture-old-report",
  "/fishing-reports/fixture-fresh-report",
  "/contact",
  "/policies",
  "/no-such-page",
];

function notice(page: Page) {
  return page.getByRole("region", { name: "Notice" });
}

test.describe("a notice before its last day has passed", () => {
  for (const url of everyPage) {
    test(`shows at the top of ${url}, under the header`, async ({ page }) => {
      await page.goto(url);

      await expect(notice(page)).toHaveText(noticeText);
      const noticeBox = await notice(page).boundingBox();
      const mainBox = await page.getByRole("main").boundingBox();
      const headerBox = await page.getByRole("banner").boundingBox();
      // First in the main content, which starts where the header ends.
      expect(noticeBox?.y).toBeCloseTo(mainBox?.y ?? NaN, 0);
      expect(mainBox?.y).toBeCloseTo(
        (headerBox?.y ?? NaN) + (headerBox?.height ?? NaN),
        0,
      );
    });
  }

  test("highlights a placeholder in it", async ({ page }) => {
    await page.goto("/");

    await expect(notice(page).locator("mark")).toHaveText("[NEW DATE]");
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await page.goto("/");
    const results = await new AxeBuilder({ page })
      .include('[aria-label="Notice"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("a notice after its last day has passed, with no new build", () => {
  for (const url of everyPage) {
    test(`is gone from ${url}`, async ({ page }) => {
      await page.goto(`${laterSite}${url}`);

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(notice(page)).toHaveCount(0);
      await expect(page.getByText(noticeText)).toHaveCount(0);
    });
  }
});

test.describe("pages are checked again without a new build", () => {
  for (const url of ["/", "/classes", "/classes/fishing"]) {
    test(`${url} is built again by the next midnight on Tampa Bay`, async ({
      request,
    }) => {
      const response = await request.get(url);
      const cacheControl = response.headers()["cache-control"] ?? "";
      const keepFor = Number(/s-maxage=(\d+)/.exec(cacheControl)?.[1]);

      // The page was built some time between these two moments, however long
      // ago, and is kept from then until the next midnight.
      const now = new Date();
      test.skip(
        schoolDate(beforeBuild) !== schoolDate(now),
        "The test run started before midnight on Tampa Bay and is still going after it.",
      );
      expect(keepFor, cacheControl).toBeGreaterThanOrEqual(
        secondsUntilNextDay(now),
      );
      expect(keepFor, cacheControl).toBeLessThanOrEqual(
        Math.ceil(secondsUntilNextDay(beforeBuild)),
      );
    });
  }
});

function secondsUntilNextDay(moment: Date) {
  return (startOfNextSchoolDay(moment).getTime() - moment.getTime()) / 1000;
}
