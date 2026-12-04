import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import { laterSite } from "./servers";

// These tests run against the fixture content in tests/fixtures/content:
//   instructors.yaml: Ana, then Ben.
//   credentials.yaml: two confirmed credentials with one not confirmed
//     between them.
//   subjects: Fishing is taught by Ana and Ben, Running a boat and Gear by
//     Ana, Conservation by Ben. So class pages cover one instructor and
//     several, and About us (all instructors) covers several. Unit tests in
//     src/content/people.test.ts cover About us with one.
// The site is built as a deploy preview (see playwright.config.ts), so the
// credential that is not confirmed shows, highlighted. Unit tests cover the
// live site, which never shows it.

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

const confirmed = [
  "Fixture confirmed credential one",
  "Fixture confirmed credential two",
];
const unconfirmed = "Fixture unconfirmed credential";
const credentialsShown = [
  "Fixture confirmed credential one",
  "Fixture unconfirmed credential (fixture not confirmed yet)",
  "Fixture confirmed credential two",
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

async function expectNoSidewaysScrolling(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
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
 * The credentials in a list: the confirmed ones plain, and on this preview
 * the one not confirmed highlighted like a placeholder, saying so.
 */
async function expectCredentials(list: Locator) {
  await expect(list.getByRole("listitem")).toHaveText(credentialsShown);

  const marked = list.locator("mark", { hasText: unconfirmed });
  await expect(marked).toHaveCount(1);
  await expect(marked).toHaveText(`${unconfirmed} (fixture not confirmed yet)`);
  expect(await isHighlighted(marked)).toBe(true);
  for (const credential of confirmed) {
    await expect(list.locator("mark", { hasText: credential })).toHaveCount(0);
  }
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

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("shows its photo slot, its sentences from content, the credentials and a link to About us", async ({
    page,
  }) => {
    await expect(
      block(page).getByRole("img", {
        name: "Photo to come: Fixture photo of the instructors",
      }),
    ).toBeVisible();
    await expect(
      block(page).getByText(
        "Fixture first sentence about who runs the school. Fixture second sentence.",
      ),
    ).toBeVisible();
    await expect(
      block(page).getByRole("heading", {
        name: "Fixture credentials",
        level: 3,
      }),
    ).toBeVisible();
    await expectCredentials(block(page).getByRole("list"));

    const about = block(page).getByRole("link", {
      name: "Fixture more about us",
    });
    await expect(about).toHaveAttribute("href", "/about");
    await about.click();
    await expect(page).toHaveURL("/about");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Fixture about us",
    );
  });

  test('comes after "What we teach"', async ({ page }) => {
    const teach = await box(
      page.getByRole("region", { name: "Fixture what we teach" }),
    );
    expect((await box(block(page))).y).toBeGreaterThanOrEqual(
      teach.y + teach.height,
    );
  });

  test("puts the photo beside the words on desktop, and above them on a phone", async ({
    page,
  }, testInfo) => {
    const photo = await box(block(page).getByRole("img"));
    const words = await box(block(page).getByText(/^Fixture first sentence/));

    if (onPhone(testInfo.project.name)) {
      expect(words.y).toBeGreaterThanOrEqual(photo.y + photo.height);
      await expectNoSidewaysScrolling(page);
    } else {
      expect(words.x).toBeGreaterThanOrEqual(photo.x + photo.width);
      expect(words.y).toBeLessThan(photo.y + photo.height);
    }
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, '[aria-labelledby="whos-teaching"]');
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
    await expect(page).toHaveTitle("Fixture about us");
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

  test("shows the credentials, then the safety summary", async ({ page }) => {
    const credentials = main(page).getByRole("region", {
      name: "Fixture credentials",
    });
    await expectCredentials(credentials.getByRole("list"));

    const safety = main(page).getByRole("region", { name: "Fixture safety" });
    await expect(safety.getByRole("listitem")).toHaveText([
      "Fixture first safety point.",
      "Fixture second safety point.",
    ]);

    await expectInOrder([instructors(page), credentials, safety]);
  });

  test("puts the instructors side by side on desktop, and one under another on a phone", async ({
    page,
  }, testInfo) => {
    const names = instructors(page).getByRole("heading", { level: 3 });
    if (onPhone(testInfo.project.name)) {
      await expectInOrder([names.nth(0), names.nth(1)]);
      await expectNoSidewaysScrolling(page);
    } else {
      expect((await box(names.nth(0))).y).toBe((await box(names.nth(1))).y);
    }
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, "main");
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

test.describe("a page the server builds again on its own, after the build", () => {
  // The later server runs with CONTEXT set to "production", unlike the
  // build. A page it builds again must still give the build's answer.
  for (const url of ["/", "/about"]) {
    test(`${url} still shows what the build showed`, async ({ page }) => {
      await page.goto(`${laterSite}${url}`);

      // The notice has ended on the later server's day, so this page was
      // built again by the server, not served as the build made it.
      await expect(page.getByRole("region", { name: "Notice" })).toHaveCount(0);
      const marked = page
        .getByRole("main")
        .locator("mark", { hasText: unconfirmed });
      await expect(marked).toHaveText(
        `${unconfirmed} (fixture not confirmed yet)`,
      );
      expect(await isHighlighted(marked)).toBe(true);
    });
  }
});
