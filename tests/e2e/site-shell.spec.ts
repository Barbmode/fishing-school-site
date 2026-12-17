import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import { everyRoute, unknownRoute } from "./routes";
import { noSchoolLineSite } from "./servers";

// These tests run against the fixture content in tests/fixtures/content, and
// one against a build of it with the school's line left out (see
// tests/e2e/serve-switches-flipped.ts).
const school = "Fixture Fishing School";
const signUpUrl = "https://signup.example.com/fixture-school";

// Where each page is listed, as `pages` in src/navigation.ts says. Moving a
// page in or out of the menu changes these lists.

/** The pages in the header menu at every size, in its order (`menu: "always"`). */
const alwaysInMenu = [
  { name: "Classes", href: "/classes" },
  { name: "Levels", href: "/levels" },
  { name: "Fishing reports", href: "/fishing-reports" },
  { name: "About us", href: "/about" },
  { name: "Questions", href: "/questions" },
];

/** The pages in the header menu on a phone only, after those (`menu: "phone"`). */
const phoneOnlyInMenu = [{ name: "Contact", href: "/contact" }];

/** Every page, as the footer lists them, in order. */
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

/** The school name, first in the header: the link home. */
const schoolNameLink = { name: school, href: "/" };

/** The button last in the header menu. */
const seeAllDatesLink = { name: "See all dates", href: signUpUrl };

const onPhone = (projectName: string) => projectName === "phone";

function mainMenu(page: Page) {
  return page.getByRole("navigation", { name: "Main" });
}

function menuButton(page: Page) {
  return page.getByRole("button", { name: "Menu" });
}

/** The first page in the menu: Classes. */
function firstMenuLink(page: Page) {
  return mainMenu(page).getByRole("link", { name: alwaysInMenu[0].name });
}

/** Expects exactly these links in a menu, in this order, each going to its page. */
async function expectLinks(
  menu: Locator,
  links: { name: string; href: string }[],
) {
  await expect(menu.getByRole("link")).toHaveText(
    links.map(({ name }) => name),
  );
  for (const { name, href } of links) {
    await expect(menu.getByRole("link", { name, exact: true })).toHaveAttribute(
      "href",
      href,
    );
  }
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

  test("opens the same five pages, then those on a phone only, then See all dates", async ({
    page,
  }) => {
    await menuButton(page).click();

    await expectLinks(mainMenu(page), [
      schoolNameLink,
      ...alwaysInMenu,
      ...phoneOnlyInMenu,
      seeAllDatesLink,
    ]);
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
    await expectLinks(mainMenu(page), [
      schoolNameLink,
      ...alwaysInMenu,
      seeAllDatesLink,
    ]);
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
    ...alwaysInMenu.map(({ name }) => name),
    seeAllDatesLink.name,
  ];

  // From the desktop breakpoint up: --breakpoint-desktop, 60rem, in
  // src/app/globals.css. Below --breakpoint-wide, 75rem, the name takes two
  // lines beside the mark, as on a phone, so it shares the row from the
  // narrowest desktop width; from there it takes one line and still shares it.
  for (const width of [960, 1100, 1199, 1200, 1280]) {
    test.describe(`at ${width}px wide`, () => {
      test.use({ viewport: { width, height: 800 } });

      test.beforeEach(async ({ page }, testInfo) => {
        test.skip(onPhone(testInfo.project.name), "desktop layout");
        await page.goto("/");
      });

      test('a name as long as "Tampa Bay Fishing School", with the mark, shares one row with the five pages and See all dates', async ({
        page,
      }) => {
        await nameTheSchool(page, "Tampa Bay Fishing School");

        expect(await headerRows(page)).toEqual([
          ["Tampa Bay Fishing School", ...pagesAndButton],
        ]);
        expect(await nameLines(page)).toBe(width < 1200 ? 2 : 1);
      });
    });
  }

  test.describe("at 1280px wide", () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test("the name, the five pages and See all dates sit on one centre line", async ({
      page,
    }, testInfo) => {
      test.skip(onPhone(testInfo.project.name), "desktop layout");
      await page.goto("/");
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      const middles = await mainMenu(page).evaluate((nav) => {
        const middle = (element: Element) => {
          const words = document.createRange();
          words.selectNodeContents(element);
          const { top, height } = words.getBoundingClientRect();
          return top + height / 2;
        };
        const links = [...nav.querySelectorAll("a, span")].filter((element) =>
          ["Classes", "Questions", "See all dates"].includes(
            element.textContent?.trim() ?? "",
          ),
        );
        const name = nav.querySelector('a[href="/"] span');
        return [name, ...links].map((element) => middle(element!));
      });
      for (const middle of middles) {
        expect(Math.abs(middle - middles[0])).toBeLessThanOrEqual(1);
      }
    });

    test("a name too long to share the row puts the five pages and See all dates together on one row under it", async ({
      page,
    }, testInfo) => {
      test.skip(onPhone(testInfo.project.name), "desktop layout");
      await page.goto("/");
      const longName =
        "The Tampa Bay and Gulf Coast School of Fishing and Boating";
      await nameTheSchool(page, longName);

      expect(await headerRows(page)).toEqual([[longName], pagesAndButton]);
    });
  });
});

/** How many lines the school's name takes in the header. */
async function nameLines(page: Page) {
  // Found by where it goes: nameTheSchool may have changed its words.
  return mainMenu(page)
    .locator('a[href="/"]')
    .first()
    .evaluate((link) => {
      const words = link.querySelector("span") ?? link;
      const lineHeight = Number.parseFloat(getComputedStyle(words).lineHeight);
      return Math.round(words.getBoundingClientRect().height / lineHeight);
    });
}

/** Shows the school under another name in the header, as if site settings gave it. */
async function nameTheSchool(page: Page, name: string) {
  await mainMenu(page)
    .getByRole("link", { name: school })
    .evaluate((link, name) => {
      // Only the words: the mark beside them stays.
      const words = link.querySelector("span") ?? link;
      words.textContent = name;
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

    await expectLinks(
      page.getByRole("navigation", { name: "Footer" }),
      footerPages,
    );
  });

  for (const url of everyPage) {
    test(`appears on ${url} with the school's details and the page links`, async ({
      page,
    }) => {
      await page.goto(url);
      const footer = page.getByRole("contentinfo");

      await expect(footer.getByText(school)).toBeVisible();
      await expect(footer.getByText("Tampa Bay, Florida")).toBeVisible();
      await expect(
        footer.getByText("Text or call (813) 555-0100"),
      ).toBeVisible();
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
      .filter({ hasText: school });
  }

  test("shows the school's line beside its name", async ({ page }) => {
    await page.goto("/");
    await expect(nameLine(page)).toHaveText(`${school} Fixture school line`);
    await expect(
      nameLine(page).getByText("Fixture school line", { exact: true }),
    ).toBeVisible();
  });

  test("shows the name alone when the school's line is left out", async ({
    page,
  }) => {
    await page.goto(`${noSchoolLineSite}/`);
    await expect(nameLine(page)).toHaveText(school);
  });
});

test.describe("not-found page", () => {
  test("an unknown URL says so, with a link home and a link to the classes", async ({
    page,
  }) => {
    const response = await page.goto(unknownRoute);
    expect(response?.status()).toBe(404);

    await expect(page).toHaveTitle(`Fixture page not found | ${school}`);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(
      "Fixture heading for a missing page",
    );
    await expect(
      main.getByText("Fixture message for a missing page."),
    ).toBeVisible();
    await expect(
      main.getByRole("link", { name: /home page/i }),
    ).toHaveAttribute("href", "/");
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

      const tooSmall = await page.locator("a, button").evaluateAll((targets) =>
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
