import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// These tests run against the fixture content in tests/fixtures/content,
// whose subjects are, in content order:
//   Fishing (adults, kids), Running a boat (adults), Conservation (kids) and
//   Gear (adults). No subject is for families, so that view is empty.
const views = [
  {
    path: "/classes",
    label: "Everyone",
    title: "Fixture all classes",
    subjects: ["Fishing", "Running a boat", "Conservation", "Gear"],
  },
  {
    path: "/classes/adults",
    label: "Adults",
    title: "Fixture classes for adults",
    subjects: ["Fishing", "Running a boat", "Gear"],
  },
  {
    path: "/classes/families",
    label: "Families",
    title: "Fixture classes for families",
    subjects: [],
  },
  {
    path: "/classes/kids",
    label: "Kids",
    title: "Fixture classes for kids",
    subjects: ["Fishing", "Conservation"],
  },
];

const noClasses = "Fixture line for a group with no classes.";

const subjectPages: Record<string, string> = {
  Fishing: "/classes/fishing",
  "Running a boat": "/classes/running-a-boat",
  Conservation: "/classes/conservation",
  Gear: "/classes/gear",
};

function viewLinks(page: Page) {
  return page.getByRole("navigation", { name: "Who the classes are for" });
}

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error(`${locator} is not on screen`);
  return found;
}

for (const view of views) {
  test.describe(`the ${view.label.toLowerCase()} view at ${view.path}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(view.path);
    });

    test("shows its title and only its subjects, in content order, each linking to its page", async ({
      page,
    }) => {
      const main = page.getByRole("main");
      await expect(page).toHaveTitle(`${view.title} | Fixture Fishing School`);
      await expect(main.getByRole("heading", { level: 1 })).toHaveText(
        view.title,
      );
      await expect(main.getByRole("heading", { level: 2 })).toHaveText(
        view.subjects,
      );
      // A view with no subjects says so instead.
      await expect(main.getByText(noClasses)).toHaveCount(
        view.subjects.length === 0 ? 1 : 0,
      );

      for (const name of view.subjects) {
        const lower = name.toLowerCase();
        await expect(main.getByRole("link", { name })).toHaveAttribute(
          "href",
          subjectPages[name],
        );
        await expect(
          main.getByText(`Fixture line about ${lower}.`),
        ).toBeVisible();
        await expect(
          main.getByRole("img", {
            name: `Photo to come: Fixture photo for ${lower}`,
          }),
        ).toBeVisible();
      }
    });

    test("links to every view and marks itself as the current one", async ({
      page,
    }) => {
      const links = viewLinks(page).getByRole("link");
      await expect(links).toHaveText(views.map(({ label }) => label));

      for (const other of views) {
        const link = viewLinks(page).getByRole("link", { name: other.label });
        await expect(link).toHaveAttribute("href", other.path);
        if (other === view) {
          await expect(link).toHaveAttribute("aria-current", "page");
        } else {
          await expect(link).not.toHaveAttribute("aria-current");
        }
      }

      // The current view looks different too, not only to screen readers.
      const current = viewLinks(page).getByRole("link", { name: view.label });
      const another = viewLinks(page).getByRole("link", {
        name: views.find((other) => other !== view)!.label,
      });
      const weight = (link: Locator) =>
        link.evaluate((element) => getComputedStyle(element).fontWeight);
      expect(await weight(current)).not.toBe(await weight(another));
    });

    test("passes the automated accessibility scan", async ({ page }) => {
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(results.violations).toEqual([]);
    });
  });
}

test.describe("without script", () => {
  test.use({ javaScriptEnabled: false });

  test("the views link to each other", async ({ page }) => {
    await page.goto("/classes");

    for (const view of [...views.slice(1), views[0]]) {
      await viewLinks(page).getByRole("link", { name: view.label }).click();
      await expect(page).toHaveURL(view.path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        view.title,
      );
      await expect(
        page.getByRole("main").getByRole("heading", { level: 2 }),
      ).toHaveText(view.subjects);
    }
  });
});

test("the classes list is in the menu and the footer", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  if (testInfo.project.name === "phone") {
    await page.getByRole("button", { name: "Menu" }).click();
  }

  await expect(
    page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Classes" }),
  ).toHaveAttribute("href", "/classes");
  await expect(
    page
      .getByRole("navigation", { name: "Footer" })
      .getByRole("link", { name: "Classes" }),
  ).toHaveAttribute("href", "/classes");
});

test("puts the subjects four across on desktop", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop layout");
  await page.goto("/classes");

  const tops = await Promise.all(
    views[0].subjects.map(
      async (name) =>
        (await box(page.getByRole("main").getByRole("link", { name }))).y,
    ),
  );
  expect(new Set(tops).size).toBe(1);
});

test("puts the subjects one under another on a phone, with no sideways scrolling", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "phone layout");
  await page.goto("/classes");

  const tops = await Promise.all(
    views[0].subjects.map(
      async (name) =>
        (await box(page.getByRole("main").getByRole("link", { name }))).y,
    ),
  );
  expect(tops).toEqual([...tops].sort((a, b) => a - b));
  expect(new Set(tops).size).toBe(tops.length);

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
