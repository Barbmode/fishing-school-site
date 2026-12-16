import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import { withLevelMarkSite } from "./servers";
import { levelWithMark } from "./switches-flipped-content";

// These tests run against the fixture content in tests/fixtures/content:
//   levels.yaml: three levels, the third's line with a placeholder, each
//     with how it is earned, and no mark pictures.
//   subjects: Fishing and Conservation count toward level 1, Running a boat
//     toward level 2, and Gear's level is still the placeholder [LEVEL]. No
//     class counts toward level 3.
// Some run against a build of it where level 1 has a mark picture (see
// tests/e2e/serve-switches-flipped.ts).

const levels = [
  {
    number: 1,
    name: "Fixture level one",
    canDoAfter: "Fixture line about what a student can do after level one.",
    howToEarn: "Fixture line about how to earn level one.",
    classes: [
      { name: "Fishing", href: "/classes/fishing" },
      { name: "Conservation", href: "/classes/conservation" },
    ],
  },
  {
    number: 2,
    name: "Fixture level two",
    canDoAfter: "Fixture line about what a student can do after level two.",
    howToEarn: "Fixture line about how to earn level two.",
    classes: [{ name: "Running a boat", href: "/classes/running-a-boat" }],
  },
  {
    number: 3,
    name: "Fixture level three",
    canDoAfter: "Fixture line about what a student can do after level [THREE].",
    howToEarn: "Fixture line about how to earn level three.",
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

type Box = Awaited<ReturnType<typeof box>>;

/** A level's number in a circle, its mark until it has a picture. */
function numberInCircle(level: Locator, number: number) {
  return level.getByText(String(number), { exact: true });
}

/** A level's mark picture. */
function markPicture(level: Locator) {
  return level.locator("img");
}

/** A level's mark: its picture, or its number in a circle. */
function mark(level: Locator, number: number) {
  return markPicture(level).or(numberInCircle(level, number));
}

/**
 * Fails unless the number shows on its own in a circle clearly larger than
 * the 44 pixels across it was before there were marks.
 */
async function expectNumberInCircle(level: Locator, number: number) {
  const circle = numberInCircle(level, number);
  await expect(circle).toBeVisible();
  const { width, height } = await box(circle);
  expect(Math.abs(width - height)).toBeLessThanOrEqual(1);
  expect(width).toBeGreaterThanOrEqual(56);
  const { radius, border, filled } = await circle.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      radius: style.borderTopLeftRadius,
      border: Number.parseFloat(style.borderTopWidth),
      filled: style.backgroundColor !== "rgba(0, 0, 0, 0)",
    };
  });
  expect(radius).toBe("50%");
  // The circle is seen: drawn as an outline, or filled.
  expect(border > 0 || filled).toBe(true);
}

/**
 * Whether a line is drawn through a point on screen, running across or
 * down: something there no more than a few pixels thick that way, with a
 * border or a background of its own. Tried a few pixels either side, as a
 * line is thinner than the gaps between pixels it can fall in.
 */
async function lineThrough(
  page: Page,
  { x, y }: { x: number; y: number },
  running: "across" | "down",
) {
  return page.evaluate(
    ({ x, y: measuredY, running }) => {
      // The page only finds what is on screen: scroll the point into view,
      // then back, so the other points' places still hold.
      const scrolled = window.scrollY;
      const pageY = measuredY + scrolled;
      window.scrollTo(0, pageY - window.innerHeight / 2);
      const y = pageY - window.scrollY;
      const across = running === "across";
      let found = false;
      for (let shift = -3; shift <= 3 && !found; shift++) {
        const at = across ? [x, y + shift] : [x + shift, y];
        for (const element of document.elementsFromPoint(at[0], at[1])) {
          const { width, height } = element.getBoundingClientRect();
          const thickness = across ? height : width;
          const length = across ? width : height;
          if (thickness > 4 || length <= thickness) continue;
          const style = getComputedStyle(element);
          const side = across ? "Top" : "Left";
          found =
            (Number.parseFloat(style[`border${side}Width`]) > 0 &&
              style[`border${side}Style`] !== "none" &&
              style[`border${side}Color`] !== "rgba(0, 0, 0, 0)") ||
            style.backgroundColor !== "rgba(0, 0, 0, 0)";
          if (found) break;
        }
      }
      window.scrollTo(0, scrolled);
      return found;
    },
    { x, y, running },
  );
}

/**
 * Fails unless a line joins each mark to the next all the way across the
 * gap between them: across on desktop, down the side on a phone.
 */
async function expectJoinedByLine(page: Page, marks: Box[], phone: boolean) {
  for (const [index, from] of marks.slice(0, -1).entries()) {
    const to = marks[index + 1];
    for (const along of [0.1, 0.5, 0.9]) {
      const point = phone
        ? {
            x: from.x + from.width / 2,
            y: from.y + from.height + (to.y - from.y - from.height) * along,
          }
        : {
            x: from.x + from.width + (to.x - from.x - from.width) * along,
            y: from.y + from.height / 2,
          };
      expect(
        await lineThrough(page, point, phone ? "down" : "across"),
        `a line from level ${index + 1}'s mark to level ${index + 2}'s, at ${along * 100}% of the way`,
      ).toBe(true);
    }
  }
}

/**
 * Fails unless the levels' marks sit in order, joined by a line: side by
 * side on desktop, each level's name under its mark; down the side on a
 * phone, each level's name beside its mark.
 */
async function expectMarksInOrder(
  page: Page,
  levelAt: (index: number) => Locator,
  phone: boolean,
) {
  const marks: Box[] = [];
  for (const [index, { number, name }] of levels.entries()) {
    const level = levelAt(index);
    const markBox = await box(mark(level, number));
    const nameBox = await box(level.getByRole("heading", { name }));
    if (phone) {
      expect(nameBox.x).toBeGreaterThanOrEqual(markBox.x + markBox.width);
      expect(nameBox.y).toBeLessThan(markBox.y + markBox.height);
    } else {
      expect(nameBox.y).toBeGreaterThanOrEqual(markBox.y + markBox.height);
      expect(Math.abs(nameBox.x - markBox.x)).toBeLessThanOrEqual(1);
    }
    marks.push(markBox);
  }

  for (const [index, each] of marks.entries()) {
    if (index === 0) continue;
    const before = marks[index - 1];
    if (phone) {
      // Down the side, in order.
      expect(Math.abs(each.x - marks[0].x)).toBeLessThanOrEqual(1);
      expect(each.y).toBeGreaterThan(before.y + before.height);
    } else {
      // In a row, in order.
      expect(Math.abs(each.y - marks[0].y)).toBeLessThanOrEqual(1);
      expect(each.x).toBeGreaterThan(before.x + before.width);
    }
  }
  await expectJoinedByLine(page, marks, phone);
}

/** Fails unless the mark picture has loaded, and is only seen, not read aloud. */
async function expectMarkPicture(level: Locator) {
  const picture = markPicture(level);
  await expect(picture).toBeVisible();
  await picture.scrollIntoViewIfNeeded();
  await expect
    .poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  // The level's name says which it is, so the picture has no words of its own.
  await expect(picture).toHaveAttribute("alt", "");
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

  test("shows its intro, then the levels' marks in order, each with the level's name and what a student can do after it", async ({
    page,
  }) => {
    await expect(
      section(page).getByText("Fixture line introducing the levels."),
    ).toBeVisible();

    await expect(section(page).getByRole("heading", { level: 3 })).toHaveText(
      levels.map(({ number, name }) => `Level ${number}: ${name}`),
    );
    await expect(steps(page)).toHaveCount(levels.length);
    for (const [index, { canDoAfter }] of levels.entries()) {
      await expect(steps(page).nth(index)).toContainText(canDoAfter);
    }
    expect(
      await isHighlighted(
        section(page).locator("mark", { hasText: "[THREE]" }),
      ),
    ).toBe(true);
  });

  test("leaves out how each level is earned, which is on the levels page", async ({
    page,
  }) => {
    await expect(section(page)).not.toContainText("Fixture how you earn it");
    for (const { howToEarn } of levels) {
      await expect(section(page)).not.toContainText(howToEarn);
    }
  });

  test("a level without a mark picture shows its number in a circle", async ({
    page,
  }) => {
    for (const [index, { number }] of levels.entries()) {
      await expectNumberInCircle(steps(page).nth(index), number);
      await expect(markPicture(steps(page).nth(index))).toHaveCount(0);
    }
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

  test('comes after "What we teach" and before the fishing reports', async ({
    page,
  }) => {
    await expectInOrder([
      page.getByRole("region", { name: "Fixture what we teach" }),
      section(page),
      page.getByRole("region", { name: "Fixture fishing report" }),
    ]);
  });

  test("puts the marks in a row joined by a line on desktop, and down the side joined by a line on a phone", async ({
    page,
  }, testInfo) => {
    const phone = onPhone(testInfo.project.name);
    await expectMarksInOrder(page, (index) => steps(page).nth(index), phone);
    if (phone) await expectNoSidewaysScrolling(page);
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

  for (const { number, canDoAfter, howToEarn } of levels) {
    test(`level ${number} says how it is earned, after what a student can do after it`, async ({
      page,
    }) => {
      const earn = level(page, number).getByText(
        `Fixture how you earn it: ${howToEarn}`,
      );
      await expect(earn).toBeVisible();
      await expectInOrder([level(page, number).getByText(canDoAfter), earn]);
    });
  }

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

  test("shows the same marks as the home page: each level's number in a circle, in a row joined by a line on desktop, and down the side on a phone", async ({
    page,
  }, testInfo) => {
    const phone = onPhone(testInfo.project.name);
    for (const { number } of levels) {
      await expectNumberInCircle(level(page, number), number);
    }
    await expectMarksInOrder(
      page,
      (index) => level(page, levels[index].number),
      phone,
    );
    if (phone) await expectNoSidewaysScrolling(page);
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, "main");
  });
});

test.describe("a level with a mark picture", () => {
  const withMark = levels[levelWithMark - 1];
  const others = levels.filter((each) => each !== withMark);

  for (const [where, path, levelAt] of [
    [
      "on the home page",
      "/",
      (page: Page, index: number) =>
        page
          .getByRole("region", { name: "Fixture levels", exact: true })
          .getByRole("listitem")
          .nth(index),
    ],
    [
      "on the levels page",
      "/levels",
      (page: Page, index: number) =>
        page.getByRole("main").locator(`#level-${levels[index].number}`),
    ],
  ] as const) {
    test.describe(where, () => {
      test.beforeEach(async ({ page }) => {
        await page.goto(`${withLevelMarkSite}${path}`);
      });

      test("shows its picture in place of its number, and the others their numbers", async ({
        page,
      }) => {
        const marked = levelAt(page, withMark.number - 1);
        await expectMarkPicture(marked);
        await expect(numberInCircle(marked, withMark.number)).toHaveCount(0);
        await expect(
          marked.getByRole("heading", {
            name: `Level ${withMark.number}: ${withMark.name}`,
          }),
        ).toBeVisible();

        for (const { number } of others) {
          const level = levelAt(page, number - 1);
          await expectNumberInCircle(level, number);
          await expect(markPicture(level)).toHaveCount(0);
        }
      });

      test("the picture is as large as the numbers' circles, and joined to them by the line", async ({
        page,
      }, testInfo) => {
        const picture = await box(
          markPicture(levelAt(page, withMark.number - 1)),
        );
        const circle = await box(
          numberInCircle(levelAt(page, others[0].number - 1), others[0].number),
        );
        expect(Math.abs(picture.width - circle.width)).toBeLessThanOrEqual(1);
        expect(Math.abs(picture.height - circle.height)).toBeLessThanOrEqual(1);

        await expectMarksInOrder(
          page,
          (index) => levelAt(page, index),
          onPhone(testInfo.project.name),
        );
      });

      test("passes the automated accessibility scan", async ({ page }) => {
        await expectPassesAxe(page, "main");
      });
    });
  }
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

    await line(page)
      .getByRole("link", { name: "Fixture how levels work" })
      .click();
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
