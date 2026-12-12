import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// These tests run against the fixture content in tests/fixtures/content:
//   levels.yaml: three levels, the third's line with a placeholder.
//   subjects: Fishing and Conservation count toward level 1, Running a boat
//     toward level 2, and Gear's level is still the placeholder [LEVEL]. No
//     class counts toward level 3.

const levels = [
  {
    number: 1,
    name: "Fixture level one",
    canDoAfter: "Fixture line about what a student can do after level one.",
    classes: [
      { name: "Fishing", href: "/classes/fishing" },
      { name: "Conservation", href: "/classes/conservation" },
    ],
  },
  {
    number: 2,
    name: "Fixture level two",
    canDoAfter: "Fixture line about what a student can do after level two.",
    classes: [{ name: "Running a boat", href: "/classes/running-a-boat" }],
  },
  {
    number: 3,
    name: "Fixture level three",
    canDoAfter: "Fixture line about what a student can do after level [THREE].",
    classes: [],
  },
];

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

/** Fails unless every one starts level with the first, side by side. */
async function expectSideBySide(locators: Locator[]) {
  const boxes = [];
  for (const locator of locators) boxes.push(await box(locator));
  for (const [index, each] of boxes.entries()) {
    expect(each.y).toBe(boxes[0].y);
    if (index > 0) {
      const before = boxes[index - 1];
      expect(each.x).toBeGreaterThanOrEqual(before.x + before.width);
    }
  }
}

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

test.describe("the home page's Levels section", () => {
  function section(page: Page) {
    return page.getByRole("region", { name: "Fixture levels" });
  }

  function steps(page: Page) {
    return section(page).getByRole("listitem");
  }

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("shows its intro, then the levels as numbered steps in order, each with its name and what a student can do after it", async ({
    page,
  }) => {
    await expect(section(page).getByText("Fixture line introducing the levels.")).toBeVisible();

    await expect(section(page).getByRole("heading", { level: 3 })).toHaveText(
      levels.map(({ number, name }) => `Level ${number}: ${name}`),
    );
    await expect(steps(page)).toHaveCount(levels.length);
    for (const [index, { number, canDoAfter }] of levels.entries()) {
      // The number shows in the step, ahead of the name.
      await expect(steps(page).nth(index)).toContainText(String(number));
      await expect(steps(page).nth(index)).toContainText(canDoAfter);
    }
    expect(
      await isHighlighted(section(page).locator("mark", { hasText: "[THREE]" })),
    ).toBe(true);
  });

  test("links to the levels page", async ({ page }) => {
    const link = section(page).getByRole("link", {
      name: "Fixture how levels work",
    });
    await expect(link).toHaveAttribute("href", "/levels");
    await link.click();
    await expect(page).toHaveURL("/levels");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Fixture levels",
    );
  });

  test('comes after "What we teach" and before the fishing report', async ({
    page,
  }) => {
    await expectInOrder([
      page.getByRole("region", { name: "Fixture what we teach" }),
      section(page),
      page.getByRole("region", { name: "Fixture fishing report" }),
    ]);
  });

  test("puts the levels side by side on desktop, and one under another on a phone", async ({
    page,
  }, testInfo) => {
    const each = levels.map((_, index) => steps(page).nth(index));
    if (onPhone(testInfo.project.name)) {
      await expectInOrder(each);
      await expectNoSidewaysScrolling(page);
    } else {
      await expectSideBySide(each);
    }
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, '[aria-labelledby="levels"]');
  });
});

test.describe("the levels page", () => {
  function main(page: Page) {
    return page.getByRole("main");
  }

  function level(page: Page, number: number) {
    return main(page).locator(`#level-${number}`);
  }

  test.beforeEach(async ({ page }) => {
    await page.goto("/levels");
  });

  test("starts with its title and intro, then each level in order", async ({
    page,
  }) => {
    await expect(page).toHaveTitle("Fixture levels | Fixture Fishing School");
    const title = main(page).getByRole("heading", { level: 1 });
    await expect(title).toHaveText("Fixture levels");
    await expect(main(page).getByRole("heading", { level: 2 })).toHaveText(
      levels.map(({ number, name }) => `Level ${number}: ${name}`),
    );

    await expectInOrder([
      title,
      main(page).getByText("Fixture line about how the levels work."),
      main(page).getByRole("heading", { level: 2 }).first(),
    ]);
  });

  for (const { number, canDoAfter, classes } of levels) {
    test(`level ${number} says what a student can do after it, and ${classes.length === 0 ? "lists no classes, as none counts toward it" : "links to each class that counts toward it"}`, async ({
      page,
    }) => {
      await expect(level(page, number)).toContainText(canDoAfter);

      const links = level(page, number).getByRole("link");
      await expect(links).toHaveText(classes.map(({ name }) => name));
      for (const { name, href } of classes) {
        await expect(
          level(page, number).getByRole("link", { name }),
        ).toHaveAttribute("href", href);
      }
      if (classes.length === 0) {
        await expect(level(page, number)).not.toContainText(
          "Fixture classes that count toward it",
        );
      } else {
        await expect(level(page, number)).toContainText(
          "Fixture classes that count toward it",
        );
      }
    });
  }

  test("a class with its level still to be decided counts toward none", async ({
    page,
  }) => {
    await expect(main(page).getByRole("link", { name: "Gear" })).toHaveCount(0);
  });

  test("a class link opens that class's page", async ({ page }) => {
    await level(page, 2).getByRole("link", { name: "Running a boat" }).click();
    await expect(page).toHaveURL("/classes/running-a-boat");
  });

  test("puts the levels side by side on desktop, and one under another on a phone", async ({
    page,
  }, testInfo) => {
    const each = levels.map(({ number }) => level(page, number));
    if (onPhone(testInfo.project.name)) {
      await expectInOrder(each);
      await expectNoSidewaysScrolling(page);
    } else {
      await expectSideBySide(each);
    }
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, "main");
  });
});

const classPages = [
  { slug: "fishing", level: "Level 1: Fixture level one" },
  { slug: "running-a-boat", level: "Level 2: Fixture level two" },
  { slug: "conservation", level: "Level 1: Fixture level one" },
  { slug: "gear", level: "[LEVEL]" },
];

test.describe('a class page\'s "Counts toward" line', () => {
  function line(page: Page) {
    return page.getByRole("main").getByText(/^Fixture counts toward/);
  }

  for (const { slug, level } of classPages) {
    test(`on /classes/${slug} names ${level === "[LEVEL]" ? "its placeholder, highlighted" : level}, with a link to how levels work`, async ({
      page,
    }) => {
      await page.goto(`/classes/${slug}`);

      await expect(line(page)).toHaveText(
        `Fixture counts toward ${level}. Fixture how levels work`,
      );
      await expect(
        line(page).getByRole("link", { name: "Fixture how levels work" }),
      ).toHaveAttribute("href", "/levels");
      if (level === "[LEVEL]") {
        expect(await isHighlighted(line(page).locator("mark"))).toBe(true);
      }
    });
  }

  test('comes with "What you\'ll learn", before "What to bring"', async ({
    page,
  }) => {
    await page.goto("/classes/fishing");

    const learn = await box(
      page.getByRole("region", { name: "Fixture what you'll learn" }),
    );
    const here = await box(line(page));
    const bring = await box(
      page.getByRole("region", { name: "Fixture what to bring" }),
    );
    expect(here.y).toBeGreaterThanOrEqual(learn.y + learn.height);
    expect(bring.y).toBeGreaterThanOrEqual(here.y + here.height);
  });

  test('comes after "Pick your class" for a class with nothing under "What you\'ll learn"', async ({
    page,
  }) => {
    await page.goto("/classes/conservation");

    await expect(
      page.getByRole("region", { name: "Fixture what you'll learn" }),
    ).toHaveCount(0);
    const pickYourClass = await box(
      page.getByRole("region", { name: "Fixture pick your class" }),
    );
    expect((await box(line(page))).y).toBeGreaterThanOrEqual(
      pickYourClass.y + pickYourClass.height,
    );
  });

  test("leads to the levels page", async ({ page }) => {
    await page.goto("/classes/fishing");

    await line(page).getByRole("link", { name: "Fixture how levels work" }).click();
    await expect(page).toHaveURL("/levels");
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await page.goto("/classes/gear");
    await expectPassesAxe(page, "main");
  });
});

test("Levels is in the menu and the footer", async ({ page }, testInfo) => {
  await page.goto("/");
  if (onPhone(testInfo.project.name)) {
    await page.getByRole("button", { name: "Menu" }).click();
  }

  for (const nav of ["Main", "Footer"]) {
    await expect(
      page
        .getByRole("navigation", { name: nav })
        .getByRole("link", { name: "Levels", exact: true }),
    ).toHaveAttribute("href", "/levels");
  }
});
