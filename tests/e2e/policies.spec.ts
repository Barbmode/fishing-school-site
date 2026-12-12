import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// These tests run against the fixture content in tests/fixtures/content:
// policies.yaml has the page's words, and the policies folder the waiver
// (with a heading, a list and a link in it), privacy (still to come from
// [ATTORNEY]) and photo consent (two paragraphs).

const policies = [
  { id: "waiver", title: "Fixture waiver" },
  { id: "privacy", title: "Fixture privacy" },
  { id: "photo-consent", title: "Fixture photo consent" },
];

const onPhone = (projectName: string) => projectName === "phone";

function main(page: Page) {
  return page.getByRole("main");
}

function section(page: Page, title: string) {
  return main(page).getByRole("region", { name: title, exact: true });
}

test.beforeEach(async ({ page }) => {
  await page.goto("/policies");
});

test("shows its title and intro, then the waiver, privacy and photo consent, in that order", async ({
  page,
}) => {
  await expect(page).toHaveTitle(
    "Fixture waiver and policies | Fixture Fishing School",
  );
  await expect(main(page).getByRole("heading", { level: 1 })).toHaveText(
    "Fixture waiver and policies",
  );
  await expect(main(page).getByText("Fixture line about the policies.")).toBeVisible();
  await expect(main(page).getByRole("heading", { level: 2 })).toHaveText(
    policies.map(({ title }) => title),
  );
});

test("draws each policy's Markdown: paragraphs, headings, lists and links", async ({
  page,
}) => {
  const waiver = section(page, "Fixture waiver");
  await expect(
    waiver.getByText("Fixture first paragraph of the waiver."),
  ).toBeVisible();
  await expect(waiver.getByRole("heading", { level: 3 })).toHaveText(
    "Fixture what we ask of you",
  );
  await expect(waiver.getByRole("listitem")).toHaveText([
    "Fixture first thing we ask.",
    "Fixture second thing we ask, with a link to fixture about us.",
  ]);
  await expect(
    waiver.getByRole("link", { name: "fixture about us" }),
  ).toHaveAttribute("href", "/about");

  await expect(
    section(page, "Fixture photo consent").getByRole("paragraph"),
  ).toHaveText([
    "Fixture first paragraph of the photo consent.",
    "Fixture second paragraph of the photo consent.",
  ]);
});

test("highlights wording still to come", async ({ page }) => {
  const mark = section(page, "Fixture privacy").locator("mark");
  await expect(mark).toHaveText("[ATTORNEY]");
  const [own, around] = await mark.evaluate((element) => [
    getComputedStyle(element).backgroundColor,
    getComputedStyle(element.parentElement!).backgroundColor,
  ]);
  expect(own).not.toBe("rgba(0, 0, 0, 0)");
  expect(own).not.toBe(around);
});

for (const { id, title } of policies) {
  test(`/policies#${id} goes straight to ${title}`, async ({ page }) => {
    await page.goto(`/policies#${id}`);

    await expect(section(page, title)).toHaveAttribute("id", id);
    await expect(
      section(page, title).getByRole("heading", { level: 2 }),
    ).toBeInViewport();
  });
}

test("on a phone, fits the screen with nothing scrolling sideways", async ({
  page,
}, testInfo) => {
  test.skip(!onPhone(testInfo.project.name), "phone layout");

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("passes the automated accessibility scan", async ({ page }) => {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

test("Waiver and policies is in the footer, not the menu", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  if (onPhone(testInfo.project.name)) {
    await page.getByRole("button", { name: "Menu" }).click();
  }

  await expect(
    page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Waiver and policies" }),
  ).toHaveCount(0);
  await expect(
    page
      .getByRole("navigation", { name: "Footer" })
      .getByRole("link", { name: "Waiver and policies" }),
  ).toHaveAttribute("href", "/policies");
});
