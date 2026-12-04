import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// These tests run against the fixture content in tests/fixtures/content and
// tests/fixtures/content/class-page.yaml. Its subjects are:
//   Fishing: an adult class and a kids' camp, the kids' camp the cheaper.
//   Running a boat: one adult class.
//   Conservation: one kids' camp, with no starting price.
//   Gear: one adult class whose facts are all placeholders.
const signUp = "https://signup.example.com/fixture-school";

const adultClass = {
  name: "Fixture adult class",
  whoFor: "Fixture line for who the adult class is for.",
};
const kidsCamp = {
  name: "Fixture kids' camp",
  whoFor: "Fixture line for who the kids' camp is for.",
  // From the "My kid" door in the fixture home page.
  ages: "Ages 7 to 12",
};

type SignUp = {
  /** The lowest starting price, or none when no version has one. */
  price?: string;
  /** Where "See dates and sign up" goes, or the placeholder shown instead. */
  goesTo: string | { placeholder: string };
};

type Version = {
  name: string;
  whoFor: string;
  ages?: string;
  length: string;
  /** "From $95", or none when the version has no starting price. */
  price?: string;
  /** The sign-up URL, or the placeholder shown instead of a link. */
  signUpUrl: string | { placeholder: string };
};

const subjects: {
  slug: string;
  name: string;
  versions: Version[];
  signUp: SignUp;
}[] = [
  {
    slug: "fishing",
    name: "Fishing",
    versions: [
      {
        ...adultClass,
        length: "Fixture length of 3 hours",
        price: "From $95",
        signUpUrl: `${signUp}/fishing-adults`,
      },
      {
        ...kidsCamp,
        length: "Fixture length of 2 mornings",
        price: "From $60",
        signUpUrl: `${signUp}/fishing-kids`,
      },
    ],
    // Two versions, so the button scrolls to them; the kids' camp is cheaper.
    signUp: { price: "From $60", goesTo: "#pick-your-class" },
  },
  {
    slug: "running-a-boat",
    name: "Running a boat",
    versions: [
      {
        ...adultClass,
        length: "Fixture length of 4 hours",
        price: "From $1,200",
        signUpUrl: `${signUp}/running-a-boat-adults`,
      },
    ],
    signUp: { price: "From $1,200", goesTo: `${signUp}/running-a-boat-adults` },
  },
  {
    slug: "conservation",
    name: "Conservation",
    versions: [
      {
        ...kidsCamp,
        length: "Fixture length of 2 hours",
        signUpUrl: `${signUp}/conservation-kids`,
      },
    ],
    signUp: { goesTo: `${signUp}/conservation-kids` },
  },
  {
    slug: "gear",
    name: "Gear",
    versions: [
      {
        ...adultClass,
        length: "[LENGTH]",
        price: "From [PRICE]",
        signUpUrl: { placeholder: "[SIGN-UP URL: GEAR]" },
      },
    ],
    signUp: {
      price: "From [PRICE]",
      goesTo: { placeholder: "[SIGN-UP URL: GEAR]" },
    },
  },
];

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error(`${locator} is not on screen`);
  return found;
}

function main(page: Page) {
  return page.getByRole("main");
}

function pickYourClass(page: Page) {
  return main(page).getByRole("region", { name: "Fixture pick your class" });
}

function signUpBox(page: Page) {
  return main(page).getByRole("region", { name: "Sign up" });
}

const onPhone = (projectName: string) => projectName === "phone";

for (const { slug, name, versions, signUp: signUpBar } of subjects) {
  test.describe(`the ${name.toLowerCase()} class page`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/classes/${slug}`);
    });

    test("starts with a back link to the classes list, then its title, its one line and its photo slot", async ({
      page,
    }) => {
      const lower = name.toLowerCase();
      await expect(page).toHaveTitle(name);

      const back = main(page).getByRole("link", { name: "All classes" });
      const title = main(page).getByRole("heading", { level: 1 });
      const line = main(page).getByText(`Fixture line about ${lower}.`);
      const photo = main(page).getByRole("img", {
        name: `Photo to come: Fixture photo for ${lower}`,
      });

      await expect(back).toHaveAttribute("href", "/classes");
      await expect(title).toHaveText(name);
      await expect(line).toBeVisible();
      await expect(photo).toBeVisible();

      const tops = [
        (await box(back)).y,
        (await box(title)).y,
        (await box(line)).y,
        (await box(photo)).y,
      ];
      expect(tops).toEqual([...tops].sort((a, b) => a - b));
    });

    test('"Pick your class" comes after the photo, with one block per class version saying who it is for, its length and its starting price', async ({
      page,
    }) => {
      const photo = await box(main(page).getByRole("img").first());
      await expect(pickYourClass(page)).toBeVisible();
      expect((await box(pickYourClass(page))).y).toBeGreaterThan(photo.y);

      await expect(
        pickYourClass(page).getByRole("heading", { level: 3 }),
      ).toHaveText(versions.map((version) => version.name));

      const blocks = pickYourClass(page).getByRole("listitem");
      await expect(blocks).toHaveCount(versions.length);
      for (const [index, version] of versions.entries()) {
        const block = blocks.nth(index);
        await expect(block).toContainText(version.whoFor);
        await expect(block).toContainText(version.length);
        if (version.ages) await expect(block).toContainText(version.ages);
        if (version.price) {
          await expect(block).toContainText(version.price);
        } else {
          await expect(block).not.toContainText("From");
        }
      }
    });

    test("each class version's dates button goes to its own sign-up URL from content", async ({
      page,
    }) => {
      const blocks = pickYourClass(page).getByRole("listitem");
      for (const [index, version] of versions.entries()) {
        const block = blocks.nth(index);
        if (typeof version.signUpUrl === "string") {
          await expect(
            block.getByRole("link", { name: `See dates for ${version.name}` }),
          ).toHaveAttribute("href", version.signUpUrl);
        } else {
          // A placeholder has nowhere to go, so it shows instead of a link.
          await expect(block.getByRole("link")).toHaveCount(0);
          await expect(
            block.getByText(version.signUpUrl.placeholder, { exact: true }),
          ).toBeVisible();
        }
      }
    });

    test("the sign-up bar shows the lowest starting price, and its button goes to the dates or to the class versions", async ({
      page,
    }) => {
      const bar = signUpBox(page);
      await expect(bar).toBeVisible();
      if (signUpBar.price) {
        await expect(bar).toContainText(signUpBar.price);
      } else {
        await expect(bar).not.toContainText("From");
      }

      const button = bar.getByRole("link", { name: "See dates and sign up" });
      if (typeof signUpBar.goesTo === "string") {
        await expect(button).toHaveAttribute("href", signUpBar.goesTo);
      } else {
        await expect(bar.getByRole("link")).toHaveCount(0);
        await expect(bar).toContainText("See dates and sign up");
        await expect(
          bar.getByText(signUpBar.goesTo.placeholder, { exact: true }),
        ).toBeVisible();
      }
    });

    test("passes the automated accessibility scan", async ({ page }) => {
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(results.violations).toEqual([]);
    });
  });
}

test("a subject that doesn't exist shows the not-found page", async ({ page }) => {
  const response = await page.goto("/classes/knots");

  expect(response?.status()).toBe(404);
  await expect(main(page).getByRole("heading", { level: 1 })).toHaveText(
    "Fixture heading for a missing page",
  );
});

test('with several class versions, "See dates and sign up" scrolls to "Pick your class"', async ({
  page,
}) => {
  await page.goto("/classes/fishing");
  const heading = pickYourClass(page).getByRole("heading", { level: 2 });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(heading).not.toBeInViewport();

  await signUpBox(page)
    .getByRole("link", { name: "See dates and sign up" })
    .click();

  await expect(page).toHaveURL("/classes/fishing#pick-your-class");
  await expect(heading).toBeInViewport();
});

test.describe("on a phone, the sign-up bar", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(!onPhone(testInfo.project.name), "phone layout");
    await page.goto("/classes/fishing");
  });

  test("is pinned to the bottom of the screen while scrolling through the class", async ({
    page,
  }) => {
    const viewport = page.viewportSize()!;
    for (const scrollY of [0, 150]) {
      await page.evaluate((y) => window.scrollTo(0, y), scrollY);
      const bar = await box(signUpBox(page));
      expect(bar.y + bar.height).toBeCloseTo(viewport.height, 0);
      expect(bar.x).toBe(0);
      expect(bar.width).toBe(viewport.width);
    }
  });

  test("never hides the link that has keyboard focus", async ({ page }) => {
    // The first dates button is below the screen, so tabbing to it scrolls
    // it up from the bottom, where the bar is.
    await main(page).getByRole("link", { name: "All classes" }).focus();
    await page.keyboard.press("Tab");
    const focused = pickYourClass(page).getByRole("link", {
      name: "See dates for Fixture adult class",
    });
    await expect(focused).toBeFocused();

    const button = await box(focused);
    const bar = await box(signUpBox(page));
    expect(button.y + button.height).toBeLessThanOrEqual(bar.y);
  });

  test("never covers the footer at the end of the page", async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

    await expect(signUpBox(page)).toBeInViewport();
    const bar = await box(signUpBox(page));
    const footer = await box(page.getByRole("contentinfo"));
    expect(bar.y + bar.height).toBeLessThanOrEqual(footer.y);
  });
});

test.describe("on desktop, the sign-up box", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(onPhone(testInfo.project.name), "desktop layout");
    await page.goto("/classes/fishing");
  });

  test("sits beside the main column, level with the top of the page", async ({
    page,
  }) => {
    const signUp = await box(signUpBox(page));
    const back = await box(main(page).getByRole("link", { name: "All classes" }));
    const photo = await box(
      main(page).getByRole("img", { name: /Fixture photo for fishing/ }),
    );

    expect(signUp.x).toBeGreaterThan(photo.x + photo.width);
    expect(signUp.y).toBeCloseTo(back.y, -1);
  });

  test("stays beside the main column while scrolling", async ({ page }) => {
    const lastBlock = pickYourClass(page).getByRole("listitem").last();
    await lastBlock.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 200));

    await expect(signUpBox(page)).toBeInViewport({ ratio: 1 });
    const signUp = await box(signUpBox(page));
    const block = await box(lastBlock);
    expect(signUp.x).toBeGreaterThan(block.x + block.width);
  });
});

test("the home page has no sign-up bar", async ({ page }) => {
  await page.goto("/");
  await expect(signUpBox(page)).toHaveCount(0);
});

test("class pages show prices only as starting prices, and no dates or open spots", async ({
  page,
}) => {
  for (const { slug } of subjects) {
    await page.goto(`/classes/${slug}`);
    const text = await main(page).innerText();

    // Every dollar amount follows "From".
    expect(text.match(/(?<!From )\$\d/g)).toBeNull();
    expect(text).not.toMatch(
      /\b(January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b|\d{1,2}\/\d{1,2}|\bspots?\b|\bseats?\b/i,
    );
  }
});
