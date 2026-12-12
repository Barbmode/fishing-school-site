import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { everyRoute, unknownRoute } from "./routes";

// These tests run against the fixture content in tests/fixtures/content.
const school = "Fixture Fishing School";
const signUpUrl = "https://signup.example.com/fixture-school";

/** The pages in the header menu, in its order (see src/navigation.ts). */
const menuPages = [
  { name: "Classes", href: "/classes" },
  { name: "Levels", href: "/levels" },
  { name: "Fishing reports", href: "/fishing-reports" },
  { name: "About us", href: "/about" },
  { name: "Questions", href: "/questions" },
];

/** Every page the footer lists, in its order (see src/navigation.ts). */
const footerPages = [
  { name: "Home", href: "/" },
  { name: "Classes", href: "/classes" },
  { name: "Levels", href: "/levels" },
  { name: "Fishing reports", href: "/fishing-reports" },
  { name: "About us", href: "/about" },
  { name: "Where we meet", href: "/where-we-meet" },
  { name: "Questions", href: "/questions" },
  { name: "Contact", href: "/contact" },
  { name: "Waiver and policies", href: "/policies" },
];

/** Every page, plus an unknown URL that shows the not-found page. */
const everyPage = [...everyRoute, unknownRoute];

const onPhone = (projectName: string) => projectName === "phone";

function mainMenu(page: Page) {
  return page.getByRole("navigation", { name: "Main" });
}

function menuButton(page: Page) {
  return page.getByRole("button", { name: "Menu" });
}

/** The first page in the menu: Classes. */
function firstMenuLink(page: Page) {
  return mainMenu(page).getByRole("link", { name: menuPages[0].name });
}

test.describe("header", () => {
  test("shows the school name from site settings, linking home", async ({
    page,
  }) => {
    await page.goto("/no-such-page");
    const home = page.getByRole("banner").getByRole("link", { name: school });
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
    const classes = firstMenuLink(page);
    await expect(classes).toBeHidden();
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");

    await menuButton(page).click();
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "true");
    await expect(classes).toBeVisible();
    await expect(
      mainMenu(page).getByRole("link", { name: "See all dates" }),
    ).toBeVisible();

    await menuButton(page).click();
    await expect(classes).toBeHidden();
  });

  test("opens the five pages, then Contact, then See all dates", async ({
    page,
  }) => {
    await menuButton(page).click();

    await expect(mainMenu(page).getByRole("link")).toHaveText([
      school,
      ...menuPages.map(({ name }) => name),
      "Contact",
      "See all dates",
    ]);
    for (const { name, href } of [
      ...menuPages,
      { name: "Contact", href: "/contact" },
    ]) {
      await expect(
        mainMenu(page).getByRole("link", { name, exact: true }),
      ).toHaveAttribute("href", href);
    }
  });

  test("works by keyboard and returns focus to the button when closed", async ({
    page,
  }) => {
    await menuButton(page).focus();
    await page.keyboard.press("Enter");
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "true");

    await page.keyboard.press("Tab");
    await expect(firstMenuLink(page)).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
    await expect(menuButton(page)).toBeFocused();
    await expect(firstMenuLink(page)).toBeHidden();
  });

  test("closes when a page in it is chosen", async ({ page }) => {
    await page.goto("/no-such-page");
    await menuButton(page).click();
    await firstMenuLink(page).click();

    await expect(page).toHaveURL("/classes");
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
    await expect(firstMenuLink(page)).toBeHidden();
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

    await expect(page).toHaveURL("/classes");
    await expect(menuButton(page)).toBeFocused();
  });

  test("is closed after going back to the previous page", async ({ page }) => {
    await page.goto("/no-such-page");
    await menuButton(page).click();
    await firstMenuLink(page).click();
    await expect(page).toHaveURL("/classes");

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

  test("shows the school name, the five pages and See all dates, with no Menu button", async ({
    page,
  }) => {
    await expect(menuButton(page)).toBeHidden();
    await expect(mainMenu(page).getByRole("link")).toHaveText([
      school,
      ...menuPages.map(({ name }) => name),
      "See all dates",
    ]);
    for (const { name, href } of menuPages) {
      await expect(
        mainMenu(page).getByRole("link", { name, exact: true }),
      ).toHaveAttribute("href", href);
    }
  });

  test("has no Home link: the school name links home", async ({ page }) => {
    await expect(
      mainMenu(page).getByRole("link", { name: "Home", exact: true }),
    ).toHaveCount(0);
    await expect(
      mainMenu(page).getByRole("link", { name: school }),
    ).toHaveAttribute("href", "/");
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

test.describe("the header's rows on desktop", () => {
  const pagesAndButton = [
    ...menuPages.map(({ name }) => name),
    "See all dates",
  ];

  // From the desktop breakpoint up: --breakpoint-desktop, 60rem, in
  // src/app/globals.css.
  for (const width of [960, 1280]) {
    test.describe(`at ${width}px wide`, () => {
      test.use({ viewport: { width, height: 800 } });

      test.beforeEach(async ({ page }, testInfo) => {
        test.skip(onPhone(testInfo.project.name), "desktop layout");
        await page.goto("/");
      });

      test('a name as long as "Tampa Bay Fishing School" shares one row with the five pages and See all dates', async ({
        page,
      }) => {
        await nameTheSchool(page, "Tampa Bay Fishing School");

        expect(await headerRows(page)).toEqual([
          ["Tampa Bay Fishing School", ...pagesAndButton],
        ]);
      });

      test("a name too long to share the row puts the five pages and See all dates together on one row under it", async ({
        page,
      }) => {
        const longName =
          "The Tampa Bay and Gulf Coast School of Fishing and Boating";
        await nameTheSchool(page, longName);

        expect(await headerRows(page)).toEqual([[longName], pagesAndButton]);
      });
    });
  }
});

/** Shows the school under another name in the header, as if site settings gave it. */
async function nameTheSchool(page: Page, name: string) {
  await mainMenu(page)
    .getByRole("link", { name: school })
    .evaluate((link, name) => {
      link.textContent = name;
    }, name);
  // Measure in the site's typeface, not the one shown while it loads.
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

/**
 * The main menu's links as the rows they sit in on screen, each row's names
 * in order. A link starts a new row when it is wholly below the row before.
 * Fails if a link runs off the side of the screen.
 */
async function headerRows(page: Page) {
  const links = await mainMenu(page)
    .getByRole("link")
    .evaluateAll((links) =>
      links.map((link) => {
        const { top, bottom, right } = link.getBoundingClientRect();
        return { name: link.textContent, top, bottom, right };
      }),
    );
  const width = page.viewportSize()?.width ?? 0;
  const rows: { bottom: number; names: (string | null)[] }[] = [];
  for (const { name, top, bottom, right } of links) {
    expect(right, `${name} runs off the screen`).toBeLessThanOrEqual(width);
    const row = rows.at(-1);
    if (row && top < row.bottom) {
      row.names.push(name);
      row.bottom = Math.max(row.bottom, bottom);
    } else {
      rows.push({ bottom, names: [name] });
    }
  }
  return rows.map(({ names }) => names);
}

test.describe("footer", () => {
  test("lists every page, in order", async ({ page }) => {
    await page.goto("/");
    const footerMenu = page.getByRole("navigation", { name: "Footer" });

    await expect(footerMenu.getByRole("link")).toHaveText(
      footerPages.map(({ name }) => name),
    );
    for (const { name, href } of footerPages) {
      await expect(
        footerMenu.getByRole("link", { name, exact: true }),
      ).toHaveAttribute("href", href);
    }
  });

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
