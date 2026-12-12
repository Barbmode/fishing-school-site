import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// These tests run against the fixture content in tests/fixtures/content.
const heroPhoto = /Fixture photo of a fishing class/;

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error(`${locator} is not on screen`);
  return found;
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("shows the headline and supporting line from content", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Learn to fish and run a boat on Tampa Bay",
  );
  await expect(
    page.getByText("Fixture supporting line for classes taught by"),
  ).toBeVisible();
});

test("shows a labelled panel in the hero photo slot until there is a photo", async ({
  page,
}) => {
  const slot = page.getByRole("img", { name: heroPhoto });
  await expect(slot).toBeVisible();
  await expect(slot).toHaveAccessibleName(
    "Photo to come: Fixture photo of a fishing class at [LOCATION 1]",
  );
  await expect(slot).toContainText("Photo to come");

  // The fixture photo slot is 3:2.
  const { width, height } = await box(slot);
  expect(width / height).toBeCloseTo(1.5, 1);
});

for (const placeholder of ["[SCHOOL NAME]", "[LOCATION 1]"]) {
  test(`highlights the placeholder ${placeholder} so nobody mistakes it for real content`, async ({
    page,
  }) => {
    const shown = page.getByText(placeholder, { exact: true });
    await expect(shown).toBeVisible();

    const [placeholderBackground, surroundingBackground] = await shown.evaluate(
      (element) => [
        getComputedStyle(element).backgroundColor,
        getComputedStyle(element.parentElement!).backgroundColor,
      ],
    );
    expect(placeholderBackground).not.toBe("rgba(0, 0, 0, 0)");
    expect(placeholderBackground).not.toBe(surroundingBackground);
  });
}

test("takes its link-preview description from the site settings", async ({
  page,
}) => {
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Fixture description of the school for link previews.",
  );
});

test("is marked do not index while the site settings hide it from search", async ({
  page,
}) => {
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
});

test("puts the headline beside the photo on desktop", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop layout");

  const photo = await box(page.getByRole("img", { name: heroPhoto }));
  const headline = await box(page.getByRole("heading", { level: 1 }));

  expect(headline.x).toBeGreaterThanOrEqual(photo.x + photo.width);
  expect(headline.y).toBeLessThan(photo.y + photo.height);
  expect(headline.y + headline.height).toBeGreaterThan(photo.y);
});

test("puts the headline below the photo on a phone, with no sideways scrolling", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "phone layout");

  const photo = await box(page.getByRole("img", { name: heroPhoto }));
  const headline = await box(page.getByRole("heading", { level: 1 }));

  expect(headline.y).toBeGreaterThanOrEqual(photo.y + photo.height);
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test.describe("who's learning", () => {
  const doors = [
    {
      title: "Just me",
      description: "Fixture line for the adults' door.",
      path: "/classes/adults",
      view: "Fixture classes for adults",
      subjects: ["Fishing", "Running a boat", "Gear"],
    },
    {
      title: "My family",
      description: "Fixture line for the families' door.",
      path: "/classes/families",
      view: "Fixture classes for families",
      // No fixture subject is for families.
      subjects: [],
    },
    {
      title: "My kid",
      description: "Fixture line for the kids' door.",
      path: "/classes/kids",
      view: "Fixture classes for kids",
      subjects: ["Fishing", "Conservation"],
    },
  ];

  function section(page: Page) {
    return page.getByRole("region", { name: "Fixture who's learning?" });
  }

  function door(page: Page, title: string) {
    return section(page).getByRole("link", { name: new RegExp(`^${title}`) });
  }

  test("shows the three doors with their titles and one-line descriptions", async ({
    page,
  }) => {
    for (const { title, description } of doors) {
      await expect(door(page, title)).toContainText(title);
      await expect(door(page, title)).toContainText(description);
    }
  });

  test('the "My kid" door gives the age range from content', async ({ page }) => {
    await expect(door(page, "My kid")).toContainText("Ages 7 to 12");
  });

  for (const { title, path, view, subjects } of doors) {
    test(`"${title}" opens the classes list for that group`, async ({ page }) => {
      await door(page, title).click();

      await expect(page).toHaveURL(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(view);
      await expect(
        page.getByRole("main").getByRole("heading", { level: 2 }),
      ).toHaveText(subjects);
    });
  }

  test('"See all dates" under the doors goes to the sign-up platform', async ({
    page,
  }) => {
    await expect(
      section(page).getByRole("link", { name: "See all dates" }),
    ).toHaveAttribute("href", "https://signup.example.com/fixture-school");
  });

  test("puts the doors in a row on desktop and one under another on a phone", async ({
    page,
  }, testInfo) => {
    const tops = await Promise.all(
      doors.map(async ({ title }) => (await box(door(page, title))).y),
    );
    if (testInfo.project.name === "desktop") {
      expect(new Set(tops).size).toBe(1);
    } else {
      expect(tops).toEqual([...tops].sort((a, b) => a - b));
      expect(new Set(tops).size).toBe(tops.length);
    }
  });
});

test.describe("what we teach", () => {
  const subjects = [
    { name: "Fishing", path: "/classes/fishing" },
    { name: "Running a boat", path: "/classes/running-a-boat" },
    { name: "Conservation", path: "/classes/conservation" },
    { name: "Gear", path: "/classes/gear" },
  ];

  function section(page: Page) {
    return page.getByRole("region", { name: "Fixture what we teach" });
  }

  test("shows every subject in content order with its photo slot, name and one line, linking to its page", async ({
    page,
  }) => {
    await expect(section(page).getByRole("heading", { level: 3 })).toHaveText(
      subjects.map(({ name }) => name),
    );

    for (const { name, path } of subjects) {
      const lower = name.toLowerCase();
      await expect(section(page).getByRole("link", { name })).toHaveAttribute(
        "href",
        path,
      );
      await expect(
        section(page).getByText(`Fixture line about ${lower}.`),
      ).toBeVisible();
      await expect(
        section(page).getByRole("img", {
          name: `Photo to come: Fixture photo for ${lower}`,
        }),
      ).toBeVisible();
    }
  });

  test("tapping a subject's photo opens its page too", async ({ page }) => {
    const photo = section(page).getByRole("img", {
      name: "Photo to come: Fixture photo for gear",
    });
    await photo.scrollIntoViewIfNeeded();
    const { x, y, width, height } = await box(photo);

    // A real tap on the photo, not on the link: the link is stretched over it.
    await page.mouse.click(x + width / 2, y + height / 2);
    await expect(page).toHaveURL("/classes/gear");
  });

  test("comes after the doors", async ({ page }) => {
    const doors = await box(
      page.getByRole("region", { name: "Fixture who's learning?" }),
    );
    const teach = await box(section(page));
    expect(teach.y).toBeGreaterThanOrEqual(doors.y + doors.height);
  });

  test("puts the subjects four across on desktop and one under another on a phone", async ({
    page,
  }, testInfo) => {
    const tops = await Promise.all(
      subjects.map(
        async ({ name }) => (await box(section(page).getByRole("link", { name }))).y,
      ),
    );
    if (testInfo.project.name === "desktop") {
      expect(new Set(tops).size).toBe(1);
    } else {
      expect(tops).toEqual([...tops].sort((a, b) => a - b));
      expect(new Set(tops).size).toBe(tops.length);
    }
  });
});

test("passes the automated accessibility scan", async ({ page }) => {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
