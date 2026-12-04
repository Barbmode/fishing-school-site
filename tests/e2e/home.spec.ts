import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator } from "@playwright/test";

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
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("passes the automated accessibility scan", async ({ page }) => {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
