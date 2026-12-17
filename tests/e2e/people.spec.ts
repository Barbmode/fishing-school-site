import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import { fixtureProofLines } from "./proof-lines";
import { withProofLinesSite } from "./servers";

// These tests run against the fixture content in tests/fixtures/content:
//   instructors.yaml: Ana, then Ben.
//   subjects: Fishing is taught by Ana and Ben, Running a boat and Gear by
//     Ana, Conservation by Ben. So class pages cover one instructor and
//     several, and About us (all instructors) covers several. Unit tests in
//     src/content/people.test.ts cover About us with one.
//   proof-lines.yaml: none. The site with its switches flipped has the
//     proof lines in tests/e2e/proof-lines.ts (see tests/e2e/servers.ts).

const ana = {
  name: "Fixture Instructor Ana",
  about: "Fixture line about Ana.",
  photo: "Photo to come: Fixture photo of Ana",
};
const ben = {
  name: "Fixture Instructor Ben",
  about: "Fixture line about Ben, who joined in [YEAR].",
  photo: "Photo to come: Fixture photo of Ben",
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

/**
 * Fails unless `after` follows `before` with only the space their column
 * keeps between any two things in it, so nothing, not even an empty list,
 * sits between them.
 */
async function expectNothingBetween(before: Locator, after: Locator) {
  const space = await before.evaluate(
    (element) => getComputedStyle(element.parentElement!).rowGap,
  );
  const above = await box(before);
  expect((await box(after)).y - (above.y + above.height)).toBeCloseTo(
    parseFloat(space),
    0,
  );
}

/**
 * Fails unless `list` shows the fixture proof lines in order, each as its
 * words alone after a plain list bullet: no badge, icon or logo drawn for
 * it, and any placeholder in it highlighted.
 */
async function expectProofLines(list: Locator) {
  await expect(list.getByRole("listitem")).toHaveText(fixtureProofLines);
  await expect(list.locator("img, svg, picture, [role=img]")).toHaveCount(0);
  for (const item of await list.getByRole("listitem").all()) {
    expect(
      await item.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          bullet: style.listStyleType,
          bulletPicture: style.listStyleImage,
          drawnBefore: getComputedStyle(element, "::before").content,
          background: style.backgroundImage,
        };
      }),
    ).toEqual({
      bullet: "disc",
      bulletPicture: "none",
      drawnBefore: "none",
      background: "none",
    });
  }
  expect(await isHighlighted(list.locator("mark", { hasText: "[YEAR]" }))).toBe(
    true,
  );
}

async function expectPassesAxe(page: Page, selector: string) {
  const results = await new AxeBuilder({ page })
    .include(selector)
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

test.describe("the home page's Who's teaching block", () => {
  function block(page: Page) {
    return page.getByRole("region", { name: "Fixture who's teaching" });
  }

  function words(page: Page) {
    return block(page).getByText(
      "Fixture first sentence about who runs the school. Fixture second sentence.",
    );
  }

  function aboutLink(page: Page) {
    return block(page).getByRole("link", { name: "Fixture more about us" });
  }

  /** The row: the photo and the words beside it. */
  function row(page: Page) {
    return block(page).locator(":scope > div");
  }

  /** The section above it, on a band of its own. */
  function whatWeTeach(page: Page) {
    return page.getByRole("region", { name: "Fixture what we teach" });
  }

  /** The section below it, on a band of its own. */
  function levels(page: Page) {
    return page.getByRole("region", { name: "Fixture levels" });
  }

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("shows its photo slot, its sentences from content and a link to About us", async ({
    page,
  }) => {
    await expect(
      block(page).getByRole("img", {
        name: "Photo to come: Fixture photo of the instructors",
      }),
    ).toBeVisible();
    await expect(words(page)).toBeVisible();
    await expect(aboutLink(page)).toHaveAttribute("href", "/about");
    await aboutLink(page).click();
    await expect(page).toHaveURL("/about");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Fixture about us",
    );
  });

  // The whole page's order is in home.spec.ts; this is the block's place in it.
  test('comes after "What we teach" and before Levels', async ({ page }) => {
    await expectInOrder([whatWeTeach(page), block(page), levels(page)]);
  });

  test('sits apart from the bands of "What we teach" above and Levels below, by the space a band gives its own words', async ({
    page,
  }) => {
    // The space between What we teach's band and its own words.
    const bandSpace = await whatWeTeach(page)
      .locator(":scope > div")
      .evaluate((element) =>
        Number.parseFloat(getComputedStyle(element).paddingTop),
      );
    expect(bandSpace).toBeGreaterThan(0);

    const above = await box(whatWeTeach(page));
    const below = await box(levels(page));
    const ours = await box(row(page));
    expect(ours.y - (above.y + above.height)).toBeCloseTo(bandSpace, 0);
    expect(below.y - (ours.y + ours.height)).toBeCloseTo(bandSpace, 0);
  });

  test("takes the full page width, sharing its row with nothing, not even the fishing report", async ({
    page,
  }) => {
    // The doors' list spans the page width, as every section does.
    const fullWidth = await box(
      page
        .getByRole("region", { name: "Fixture who's learning?" })
        .getByRole("list"),
    );
    const ours = await box(row(page));
    expect(ours.x).toBeCloseTo(fullWidth.x, 0);
    expect(ours.width).toBeCloseTo(fullWidth.width, 0);

    // The fixture's fresh report shows on the home page, on a row of its own.
    const teaching = await box(block(page));
    const report = await box(
      page.getByRole("region", { name: "Fixture fishing report" }),
    );
    expect(report.y).toBeGreaterThanOrEqual(teaching.y + teaching.height);
  });

  test("shows the photo as a small circle beside the words, on desktop and on a phone", async ({
    page,
  }, testInfo) => {
    const slot = block(page).getByRole("img");
    const photo = await box(slot);
    const wordsBox = await box(words(page));
    const ours = await box(row(page));

    expect(wordsBox.x).toBeGreaterThanOrEqual(photo.x + photo.width);
    expect(wordsBox.y).toBeLessThan(photo.y + photo.height);
    // Small: a slim row, not a half-page photo.
    expect(photo.width / ours.width).toBeLessThan(0.25);
    // Round: its frame is a circle.
    expect(Math.abs(photo.width - photo.height)).toBeLessThanOrEqual(1);
    expect(
      await slot.evaluate(
        (element) =>
          getComputedStyle(element.parentElement!).borderTopLeftRadius,
      ),
    ).toBe("50%");
    if (onPhone(testInfo.project.name)) await expectNoSidewaysScrolling(page);
  });

  test("with no proof lines, shows nothing for them: no heading, no list and no gap", async ({
    page,
  }) => {
    await expect(block(page).getByRole("list")).toHaveCount(0);
    await expect(block(page).getByRole("heading")).toHaveCount(1);
    await expectNothingBetween(words(page), aboutLink(page));
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, '[aria-labelledby="whos-teaching"]');
  });

  test.describe("with proof lines", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${withProofLinesSite}/`);
    });

    test("shows them under the words, as text alone, before the link to About us", async ({
      page,
    }, testInfo) => {
      const list = block(page).getByRole("list");
      await expectProofLines(list);
      await expectInOrder([words(page), list, aboutLink(page)]);
      // Beside the photo on desktop, as the words are.
      const wordsBox = await box(words(page));
      expect((await box(list)).x).toBeGreaterThanOrEqual(wordsBox.x);
      if (onPhone(testInfo.project.name)) await expectNoSidewaysScrolling(page);
    });

    test('"More about us" still links to About us', async ({ page }) => {
      await expect(aboutLink(page)).toHaveAttribute("href", "/about");
    });

    test("passes the automated accessibility scan", async ({ page }) => {
      await expectPassesAxe(page, '[aria-labelledby="whos-teaching"]');
    });
  });
});

test.describe("the About us page", () => {
  function main(page: Page) {
    return page.getByRole("main");
  }

  function instructors(page: Page) {
    return main(page).getByRole("region", { name: "Fixture your instructors" });
  }

  test.beforeEach(async ({ page }) => {
    await page.goto("/about");
  });

  test("starts with its title and the school's story", async ({ page }) => {
    await expect(page).toHaveTitle("Fixture about us | Fixture Fishing School");
    const title = main(page).getByRole("heading", { level: 1 });
    await expect(title).toHaveText("Fixture about us");

    await expectInOrder([
      title,
      main(page).getByText("Fixture first paragraph of the school's story."),
      main(page).getByText("Fixture second paragraph of the school's story."),
      instructors(page),
    ]);
  });

  test("shows every instructor in content order, each with a photo slot, name and one line, under a heading for several", async ({
    page,
  }) => {
    await expect(
      instructors(page).getByRole("heading", { level: 2 }),
    ).toHaveText("Fixture your instructors");
    await expect(
      instructors(page).getByRole("heading", { level: 3 }),
    ).toHaveText([ana.name, ben.name]);

    const cards = instructors(page).getByRole("listitem");
    await expect(cards).toHaveCount(2);
    for (const [index, { about, photo }] of [ana, ben].entries()) {
      await expect(cards.nth(index)).toContainText(about);
      await expect(
        cards.nth(index).getByRole("img", { name: photo }),
      ).toBeVisible();
    }
    // A placeholder in an instructor's line is highlighted.
    expect(
      await isHighlighted(
        instructors(page).locator("mark", { hasText: "[YEAR]" }),
      ),
    ).toBe(true);
  });

  test("shows the safety summary after the instructors", async ({ page }) => {
    const safety = main(page).getByRole("region", { name: "Fixture safety" });
    await expect(safety.getByRole("listitem")).toHaveText([
      "Fixture first safety point.",
      "Fixture second safety point.",
    ]);

    await expectInOrder([instructors(page), safety]);
  });

  test("puts the instructors side by side on desktop, and one under another on a phone", async ({
    page,
  }, testInfo) => {
    const names = instructors(page).getByRole("heading", { level: 3 });
    if (onPhone(testInfo.project.name)) {
      await expectInOrder([names.nth(0), names.nth(1)]);
      await expectNoSidewaysScrolling(page);
    } else {
      // The same row, to within a pixel's rounding.
      expect((await box(names.nth(0))).y).toBeCloseTo(
        (await box(names.nth(1))).y,
        0,
      );
    }
  });

  test("with no proof lines, shows nothing for them: no list and no gap after the story", async ({
    page,
  }) => {
    const title = main(page).getByRole("heading", { level: 1 });
    const story = title.locator("..");
    await expect(story.getByRole("list")).toHaveCount(0);
    await expect(story.getByRole("heading")).toHaveCount(1);
    await expectNothingBetween(story, instructors(page));
    await expect(story.locator(":scope > *").last()).toHaveText(
      "Fixture second paragraph of the school's story.",
    );
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, "main");
  });

  test.describe("with proof lines", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${withProofLinesSite}/about`);
    });

    function proofLines(page: Page) {
      return main(page)
        .getByRole("list")
        .filter({ hasText: fixtureProofLines[0] });
    }

    test("shows the same ones as the home page, under the story and before the instructors", async ({
      page,
    }, testInfo) => {
      await expect(proofLines(page)).toHaveCount(1);
      await expectProofLines(proofLines(page));
      await expectInOrder([
        main(page).getByText("Fixture second paragraph of the school's story."),
        proofLines(page),
        instructors(page),
      ]);
      if (onPhone(testInfo.project.name)) await expectNoSidewaysScrolling(page);
    });

    test("passes the automated accessibility scan", async ({ page }) => {
      await expectPassesAxe(page, "main");
    });
  });
});

const classPages = [
  {
    slug: "fishing",
    name: "Fishing",
    instructors: [ana, ben],
    aboutLink: "Fixture more about your instructors",
  },
  {
    slug: "running-a-boat",
    name: "Running a boat",
    instructors: [ana],
    aboutLink: "Fixture more about your instructor",
  },
  {
    slug: "conservation",
    name: "Conservation",
    instructors: [ben],
    aboutLink: "Fixture more about your instructor",
  },
];

for (const { slug, name, instructors, aboutLink } of classPages) {
  test.describe(`the ${name.toLowerCase()} class page's "Who teaches this class"`, () => {
    function section(page: Page) {
      return page
        .getByRole("main")
        .getByRole("region", { name: "Fixture who teaches this class" });
    }

    test.beforeEach(async ({ page }) => {
      await page.goto(`/classes/${slug}`);
    });

    test(`comes after "Pick your class", with a row for each of its ${instructors.length === 1 ? "one instructor" : "instructors"}`, async ({
      page,
    }) => {
      const pickYourClass = await box(
        page.getByRole("region", { name: "Fixture pick your class" }),
      );
      expect((await box(section(page))).y).toBeGreaterThanOrEqual(
        pickYourClass.y + pickYourClass.height,
      );

      await expect(section(page).getByRole("heading", { level: 3 })).toHaveText(
        instructors.map((instructor) => instructor.name),
      );
      const rows = section(page).getByRole("listitem");
      await expect(rows).toHaveCount(instructors.length);
      for (const [index, instructor] of instructors.entries()) {
        await expect(rows.nth(index)).toContainText(instructor.about);
        await expect(
          rows.nth(index).getByRole("img", { name: instructor.photo }),
        ).toBeVisible();
      }
    });

    test(`links to About us, worded for ${instructors.length === 1 ? "one instructor" : "several"}`, async ({
      page,
    }) => {
      await expect(section(page).getByRole("link")).toHaveCount(1);
      await expect(
        section(page).getByRole("link", { name: aboutLink, exact: true }),
      ).toHaveAttribute("href", "/about");
    });

    test("puts each instructor's photo beside their name, with no sideways scrolling", async ({
      page,
    }) => {
      for (const [index, instructor] of instructors.entries()) {
        const row = section(page).getByRole("listitem").nth(index);
        const photo = await box(row.getByRole("img"));
        const heading = await box(
          row.getByRole("heading", { name: instructor.name }),
        );
        expect(heading.x).toBeGreaterThanOrEqual(photo.x + photo.width);
        expect(heading.y).toBeLessThan(photo.y + photo.height);
      }
      await expectNoSidewaysScrolling(page);
    });

    test("passes the automated accessibility scan", async ({ page }) => {
      await expectPassesAxe(page, '[aria-labelledby="who-teaches"]');
    });
  });
}

test("About us is in the menu and the footer", async ({ page }, testInfo) => {
  await page.goto("/");
  if (onPhone(testInfo.project.name)) {
    await page.getByRole("button", { name: "Menu" }).click();
  }

  for (const nav of ["Main", "Footer"]) {
    await expect(
      page
        .getByRole("navigation", { name: nav })
        .getByRole("link", { name: "About us" }),
    ).toHaveAttribute("href", "/about");
  }
});
