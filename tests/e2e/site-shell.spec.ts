import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { everyRoute, unknownRoute } from "./routes";
import { noSchoolLineSite } from "./servers";

// These tests run against the fixture content in tests/fixtures/content, and
// one against a build of it with the school's line left out (see
// tests/e2e/serve-switches-flipped.ts).
const signUpUrl = "https://signup.example.com/fixture-school";

/** Every page, plus an unknown URL that shows the not-found page. */
const everyPage = [...everyRoute, unknownRoute];

const onPhone = (projectName: string) => projectName === "phone";

function mainMenu(page: Page) {
  return page.getByRole("navigation", { name: "Main" });
}

function menuButton(page: Page) {
  return page.getByRole("button", { name: "Menu" });
}

test.describe("header", () => {
  test("shows the school name from site settings, linking home", async ({
    page,
  }) => {
    await page.goto("/no-such-page");
    const home = page
      .getByRole("banner")
      .getByRole("link", { name: "Fixture Fishing School" });
    await expect(home).toBeVisible();
    await home.click();
    await expect(page).toHaveURL("/");
  });
});

test.describe("menu on a phone", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(!onPhone(testInfo.project.name), "phone menu");
    await page.goto("/");
  });

  test("a labelled Menu button opens and closes the list of pages", async ({
    page,
  }) => {
    const home = mainMenu(page).getByRole("link", { name: "Home" });
    await expect(home).toBeHidden();
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");

    await menuButton(page).click();
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "true");
    await expect(home).toBeVisible();
    await expect(
      mainMenu(page).getByRole("link", { name: "See all dates" }),
    ).toBeVisible();

    await menuButton(page).click();
    await expect(home).toBeHidden();
  });

  test("works by keyboard and returns focus to the button when closed", async ({
    page,
  }) => {
    await menuButton(page).focus();
    await page.keyboard.press("Enter");
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "true");

    await page.keyboard.press("Tab");
    await expect(mainMenu(page).getByRole("link", { name: "Home" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
    await expect(menuButton(page)).toBeFocused();
    await expect(mainMenu(page).getByRole("link", { name: "Home" })).toBeHidden();
  });

  test("closes when a page in it is chosen", async ({ page }) => {
    await page.goto("/no-such-page");
    await menuButton(page).click();
    await mainMenu(page).getByRole("link", { name: "Home" }).click();

    await expect(page).toHaveURL("/");
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
    await expect(mainMenu(page).getByRole("link", { name: "Home" })).toBeHidden();
  });

  test("hands focus back to the Menu button when a page is chosen by keyboard", async ({
    page,
  }) => {
    // Leaving the not-found page reloads the whole page, which resets focus
    // anyway, so this starts on a real page.
    await menuButton(page).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL("/");
    await expect(menuButton(page)).toBeFocused();
  });

  test("is closed after going back to the previous page", async ({ page }) => {
    await page.goto("/no-such-page");
    await menuButton(page).click();
    await mainMenu(page).getByRole("link", { name: "Home" }).click();
    await expect(page).toHaveURL("/");

    await menuButton(page).click();
    await page.goBack();

    await expect(page).toHaveURL("/no-such-page");
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
  });

  test("passes the automated accessibility scan with the menu open", async ({
    page,
  }) => {
    await menuButton(page).click();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("links across the top on desktop", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(onPhone(testInfo.project.name), "desktop links");
    await page.goto("/");
  });

  test("shows the pages as links with no Menu button", async ({ page }) => {
    await expect(menuButton(page)).toBeHidden();
    await expect(mainMenu(page).getByRole("link", { name: "Home" })).toBeVisible();
    await expect(mainMenu(page).getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  test('"See all dates" goes to the sign-up platform and is the only solid button', async ({
    page,
  }) => {
    const seeAllDates = mainMenu(page).getByRole("link", {
      name: "See all dates",
    });
    await expect(seeAllDates).toBeVisible();
    await expect(seeAllDates).toHaveAttribute("href", signUpUrl);

    const solid = await page
      .getByRole("banner")
      .getByRole("link")
      .evaluateAll((links) =>
        links
          .filter(
            (link) =>
              getComputedStyle(link).backgroundColor !== "rgba(0, 0, 0, 0)",
          )
          .map((link) => link.textContent),
      );
    expect(solid).toEqual(["See all dates"]);
  });
});

test.describe("footer", () => {
  for (const url of everyPage) {
    test(`appears on ${url} with the school's details and the page links`, async ({
      page,
    }) => {
      await page.goto(url);
      const footer = page.getByRole("contentinfo");

      await expect(footer.getByText("Fixture Fishing School")).toBeVisible();
      await expect(footer.getByText("Tampa Bay, Florida")).toBeVisible();
      await expect(footer.getByText("Text or call (813) 555-0100")).toBeVisible();
      await expect(
        footer.getByRole("link", { name: "Call (813) 555-0100" }),
      ).toHaveAttribute("href", "tel:+18135550100");
      await expect(
        footer.getByRole("link", { name: "Text (813) 555-0100" }),
      ).toHaveAttribute("href", "sms:+18135550100");
      await expect(
        footer.getByRole("link", { name: "hello@example.com" }),
      ).toHaveAttribute("href", "mailto:hello@example.com");
      await expect(
        footer
          .getByRole("navigation", { name: "Footer" })
          .getByRole("link", { name: "Home" }),
      ).toHaveAttribute("href", "/");
      await expect(
        footer.getByText("Fixture merchandise line about caps at sign-up."),
      ).toBeVisible();
    });
  }

  /** The footer's line with the school's name in it. */
  function nameLine(page: Page) {
    return page
      .getByRole("contentinfo")
      .getByRole("paragraph")
      .filter({ hasText: "Fixture Fishing School" });
  }

  test("shows the school's line beside its name", async ({ page }) => {
    await page.goto("/");
    await expect(nameLine(page)).toHaveText(
      "Fixture Fishing School Fixture school line",
    );
    await expect(
      nameLine(page).getByText("Fixture school line", { exact: true }),
    ).toBeVisible();
  });

  test("shows the name alone when the school's line is left out", async ({
    page,
  }) => {
    await page.goto(`${noSchoolLineSite}/`);
    await expect(nameLine(page)).toHaveText("Fixture Fishing School");
  });
});

test.describe("not-found page", () => {
  test("an unknown URL says so, with a link home and a link to the classes", async ({
    page,
  }) => {
    const response = await page.goto(unknownRoute);
    expect(response?.status()).toBe(404);

    await expect(page).toHaveTitle(
      "Fixture page not found | Fixture Fishing School",
    );
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(
      "Fixture heading for a missing page",
    );
    await expect(main.getByText("Fixture message for a missing page.")).toBeVisible();
    await expect(main.getByRole("link", { name: /home page/i })).toHaveAttribute(
      "href",
      "/",
    );
    await expect(main.getByRole("link", { name: /classes/i })).toHaveAttribute(
      "href",
      "/classes",
    );
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await page.goto(unknownRoute);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("landmarks, skip link and headings", () => {
  for (const url of everyPage) {
    test(`are correct on ${url}`, async ({ page }) => {
      await page.goto(url);

      await expect(page.getByRole("banner")).toHaveCount(1);
      await expect(page.getByRole("main")).toHaveCount(1);
      await expect(page.getByRole("contentinfo")).toHaveCount(1);
      await expect(mainMenu(page)).toHaveCount(1);

      // The skip link is the first thing the keyboard reaches, and it moves focus to the main content.
      await page.keyboard.press("Tab");
      const skip = page.getByRole("link", { name: "Skip to main content" });
      await expect(skip).toBeFocused();
      await expect(skip).toBeVisible();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("main")).toBeFocused();

      // One h1, and no heading skips a level.
      const levels = await page
        .getByRole("heading")
        .evaluateAll((headings) =>
          headings.map((heading) => Number(heading.tagName.slice(1))),
        );
      expect(levels[0]).toBe(1);
      expect(levels.filter((level) => level === 1)).toHaveLength(1);
      levels.forEach((level, index) => {
        if (index > 0) expect(level).toBeLessThanOrEqual(levels[index - 1] + 1);
      });
    });
  }
});

test.describe("touch targets", () => {
  for (const url of everyPage) {
    test(`every link and button on ${url} is at least 44px each way`, async ({
      page,
    }, testInfo) => {
      await page.goto(url);
      if (onPhone(testInfo.project.name)) await menuButton(page).click();

      const tooSmall = await page
        .locator("a, button")
        .evaluateAll((targets) =>
          targets
            .map((target) => ({
              name: target.textContent?.trim(),
              box: target.getBoundingClientRect(),
            }))
            // Skip what isn't on screen, such as the skip link until it has focus.
            .filter(({ box }) => box.width > 1 && box.height > 1)
            .filter(({ box }) => box.width < 44 || box.height < 44)
            .map(({ name, box }) => `${name} (${box.width}x${box.height})`),
        );
      expect(tooSmall).toEqual([]);
    });
  }
});
