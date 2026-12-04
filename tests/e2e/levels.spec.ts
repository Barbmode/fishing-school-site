import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// These tests run against the fixture levels in
// tests/fixtures/content/levels.yaml: three levels. Fishing and gear count
// toward level 1 and running a boat toward level 2. Conservation's level is
// a placeholder, so level 3 has no classes.
const levels = [
  {
    heading: "Level 1 Fixture level one",
    canDo: "Fixture line for what you can do after level one.",
    classes: [
      { name: "Fishing", href: "/classes/fishing" },
      { name: "Gear", href: "/classes/gear" },
    ],
  },
  {
    heading: "Level 2 Fixture level two",
    canDo: "Fixture line for what you can do after level two.",
    classes: [{ name: "Running a boat", href: "/classes/running-a-boat" }],
  },
  {
    heading: "Level 3 [LEVEL 3 NAME]",
    canDo: "Fixture line for what you can do after level three.",
    classes: [],
  },
];

/** What each class page says it counts toward. */
const classLevels = [
  { slug: "fishing", countsToward: "Level 1: Fixture level one" },
  { slug: "running-a-boat", countsToward: "Level 2: Fixture level two" },
  { slug: "gear", countsToward: "Level 1: Fixture level one" },
  { slug: "conservation", countsToward: "[LEVEL]" },
];

const levelsLink = "Fixture how levels work";
const scanTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

const onPhone = (projectName: string) => projectName === "phone";

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error(`${locator} is not on screen`);
  return found;
}

function main(page: Page) {
  return page.getByRole("main");
}

function homeLevels(page: Page) {
  return main(page).getByRole("region", { name: "Fixture levels" });
}

/** The levels, as numbered steps. */
function steps(scope: Locator) {
  return scope.locator("ol > li");
}

/** On a phone, one under another; on desktop, side by side in one row. */
async function expectLaidOut(scope: Locator, projectName: string) {
  const boxes = await Promise.all((await steps(scope).all()).map(box));
  expect(boxes).toHaveLength(levels.length);
  boxes.slice(1).forEach((step, index) => {
    const before = boxes[index];
    if (onPhone(projectName)) {
      expect(step.y).toBeGreaterThanOrEqual(before.y + before.height);
      expect(step.x).toBe(before.x);
    } else {
      expect(step.y).toBe(before.y);
      expect(step.x).toBeGreaterThanOrEqual(before.x + before.width);
    }
  });
}

test.describe("the home page's levels", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("come after what we teach and before who's teaching", async ({
    page,
  }) => {
    const teach = await box(
      page.getByRole("region", { name: "Fixture what we teach" }),
    );
    const section = await box(homeLevels(page));
    const teaching = await box(
      page.getByRole("region", { name: "Fixture who's teaching" }),
    );
    expect(section.y).toBeGreaterThanOrEqual(teach.y + teach.height);
    expect(teaching.y).toBeGreaterThanOrEqual(section.y + section.height);
  });

  test("show a short intro, then the levels in order as numbered steps", async ({
    page,
  }) => {
    const section = homeLevels(page);
    await expect(section.getByRole("heading", { level: 2 })).toHaveText(
      "Fixture levels",
    );
    await expect(section).toContainText(
      "Fixture intro to the levels on the home page.",
    );
    await expect(steps(section).getByRole("heading", { level: 3 })).toHaveText(
      levels.map(({ heading }) => heading),
    );
  });

  test("highlight a placeholder in a level's name", async ({ page }) => {
    await expect(
      homeLevels(page).locator("mark", { hasText: "[LEVEL 3 NAME]" }),
    ).toBeVisible();
  });

  test("link to the levels page", async ({ page }) => {
    const link = homeLevels(page).getByRole("link", { name: levelsLink });
    await expect(link).toHaveAttribute("href", "/levels");

    await link.click();
    await expect(page).toHaveURL("/levels");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Fixture how levels work",
    );
  });

  test("sit side by side on desktop and one under another on a phone", async ({
    page,
  }, testInfo) => {
    await expectLaidOut(homeLevels(page), testInfo.project.name);
  });

  test("pass the automated accessibility scan", async ({ page }) => {
    const results = await new AxeBuilder({ page })
      .include('[aria-labelledby="levels"]')
      .withTags(scanTags)
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("the levels page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/levels");
  });

  test("has its title and intro from content", async ({ page }) => {
    await expect(page).toHaveTitle("Fixture how levels work");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Fixture how levels work",
    );
    await expect(main(page)).toContainText("Fixture intro to how levels work.");
  });

  test("shows each level in order, with its number, its name and what a student can do after it", async ({
    page,
  }) => {
    await expect(steps(main(page)).getByRole("heading", { level: 2 })).toHaveText(
      levels.map(({ heading }) => heading),
    );
    for (const [index, { canDo }] of levels.entries()) {
      await expect(steps(main(page)).nth(index)).toContainText(canDo);
    }
  });

  test("lists the classes that count toward each level, linking to their pages, and leaves the list out for a level with none", async ({
    page,
  }) => {
    for (const [index, { classes }] of levels.entries()) {
      const step = steps(main(page)).nth(index);
      if (classes.length === 0) {
        await expect(step.getByRole("link")).toHaveCount(0);
        await expect(step).not.toContainText(
          "Fixture classes that count toward it",
        );
        continue;
      }
      await expect(step.getByRole("heading", { level: 3 })).toHaveText(
        "Fixture classes that count toward it",
      );
      await expect(step.getByRole("link")).toHaveText(
        classes.map(({ name }) => name),
      );
      for (const { name, href } of classes) {
        await expect(step.getByRole("link", { name })).toHaveAttribute(
          "href",
          href,
        );
      }
    }
  });

  test("a class's link opens its page", async ({ page }) => {
    await steps(main(page)).nth(1).getByRole("link", { name: "Running a boat" }).click();
    await expect(page).toHaveURL("/classes/running-a-boat");
  });

  test("highlights a placeholder in a level's name", async ({ page }) => {
    await expect(
      main(page).locator("mark", { hasText: "[LEVEL 3 NAME]" }),
    ).toBeVisible();
  });

  test("puts the levels side by side on desktop and one under another on a phone", async ({
    page,
  }, testInfo) => {
    await expectLaidOut(main(page), testInfo.project.name);
  });

  test("fits a phone's screen with no sideways scrolling", async ({
    page,
  }, testInfo) => {
    test.skip(!onPhone(testInfo.project.name), "phone layout");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflow).toBe(false);
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    const results = await new AxeBuilder({ page }).withTags(scanTags).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("a class page's level", () => {
  for (const { slug, countsToward } of classLevels) {
    test(`the ${slug} page says, under what you'll learn, that it counts toward ${countsToward}, with a link to how levels work`, async ({
      page,
    }) => {
      await page.goto(`/classes/${slug}`);
      const learn = main(page).getByRole("region", {
        name: "Fixture what you'll learn",
      });
      await expect(learn).toContainText(`Counts toward ${countsToward}`);
      await expect(learn.getByRole("link", { name: levelsLink })).toHaveAttribute(
        "href",
        "/levels",
      );
    });
  }

  test("comes after the list of what you'll learn", async ({ page }) => {
    await page.goto("/classes/fishing");
    const learn = main(page).getByRole("region", {
      name: "Fixture what you'll learn",
    });
    const list = await box(learn.getByRole("list"));
    const line = await box(learn.getByText("Counts toward"));
    expect(line.y).toBeGreaterThanOrEqual(list.y + list.height);
  });

  test("highlights a level that is still a placeholder", async ({ page }) => {
    await page.goto("/classes/conservation");
    await expect(
      main(page).locator("mark", { hasText: "[LEVEL]" }),
    ).toBeVisible();
  });

  test("links to the levels page", async ({ page }) => {
    await page.goto("/classes/gear");
    await main(page).getByRole("link", { name: levelsLink }).click();
    await expect(page).toHaveURL("/levels");
  });
});

test.describe("navigation", () => {
  test("the menu links to the levels page", async ({ page }, testInfo) => {
    await page.goto("/");
    if (onPhone(testInfo.project.name)) {
      await page.getByRole("button", { name: "Menu" }).click();
    }
    const link = page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Levels" });

    await expect(link).toHaveAttribute("href", "/levels");
    await link.click();
    await expect(page).toHaveURL("/levels");
  });

  test("the footer links to the levels page", async ({ page }) => {
    await page.goto("/");
    await expect(
      page
        .getByRole("navigation", { name: "Footer" })
        .getByRole("link", { name: "Levels" }),
    ).toHaveAttribute("href", "/levels");
  });
});
