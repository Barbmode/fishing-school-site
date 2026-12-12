import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// These tests run against the fixture content in tests/fixtures/content:
//   locations.yaml: the ramp, then the park, whose address is a placeholder.
//   subjects: Fishing and Running a boat meet at the ramp, Conservation at
//     the park, and Gear's place is still the placeholder [LOCATION].

const ramp = {
  id: "fixture-ramp",
  name: "Fixture Boat Ramp",
  address: "100 Fixture Way, Tampa, FL 33602",
  parking: "Fixture parking note for the ramp.",
};
const park = {
  id: "fixture-park",
  name: "Fixture Park",
  address: "[ADDRESS: FIXTURE PARK]",
  parking: "Fixture parking note for the park.",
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

async function expectPassesAxe(page: Page, selector: string) {
  const results = await new AxeBuilder({ page })
    .include(selector)
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

test.describe("the Where we meet page", () => {
  function main(page: Page) {
    return page.getByRole("main");
  }

  function place(page: Page, id: string) {
    return main(page).locator(`#place-${id}`);
  }

  test.beforeEach(async ({ page }) => {
    await page.goto("/where-we-meet");
  });

  test("starts with its title and intro, then each place in content order", async ({
    page,
  }) => {
    await expect(page).toHaveTitle(
      "Fixture where we meet | Fixture Fishing School",
    );
    const title = main(page).getByRole("heading", { level: 1 });
    await expect(title).toHaveText("Fixture where we meet");
    await expect(main(page).getByRole("heading", { level: 2 })).toHaveText([
      ramp.name,
      park.name,
    ]);

    await expectInOrder([
      title,
      main(page).getByText("Fixture line about where classes meet."),
      place(page, ramp.id),
    ]);
  });

  for (const { id, name, address, parking } of [ramp, park]) {
    test(`shows ${name}'s address and parking note`, async ({ page }) => {
      await expect(place(page, id)).toContainText(address);
      await expect(place(page, id)).toContainText(`Fixture parking: ${parking}`);
    });
  }

  test("links each place to the visitor's maps app at its address", async ({
    page,
  }) => {
    const link = place(page, ramp.id).getByRole("link", {
      name: `Fixture open in maps for ${ramp.name}`,
    });
    const href = new URL((await link.getAttribute("href")) ?? "");
    expect(href.origin).toBe("https://www.google.com");
    expect(href.pathname).toBe("/maps/search/");
    expect(href.searchParams.get("api")).toBe("1");
    expect(href.searchParams.get("query")).toBe(ramp.address);
  });

  test("a place whose address is still a placeholder has it highlighted, and no maps link yet", async ({
    page,
  }) => {
    expect(
      await isHighlighted(
        place(page, park.id).locator("mark", { hasText: park.address }),
      ),
    ).toBe(true);
    await expect(place(page, park.id).getByRole("link")).toHaveCount(0);
  });

  test("has no embedded map", async ({ page }) => {
    await expect(main(page).locator("iframe")).toHaveCount(0);
  });

  test("puts the places side by side on desktop, and one under another on a phone", async ({
    page,
  }, testInfo) => {
    if (onPhone(testInfo.project.name)) {
      await expectInOrder([place(page, ramp.id), place(page, park.id)]);
      await expectNoSidewaysScrolling(page);
    } else {
      const [first, second] = [
        await box(place(page, ramp.id)),
        await box(place(page, park.id)),
      ];
      expect(second.y).toBe(first.y);
      expect(second.x).toBeGreaterThanOrEqual(first.x + first.width);
    }
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, "main");
  });
});

test.describe("the home page's Where we meet section", () => {
  function section(page: Page) {
    return page.getByRole("region", { name: "Fixture where we meet" });
  }

  function map(page: Page) {
    return section(page).getByRole("img", {
      name: "Photo to come: Fixture map of where classes meet",
    });
  }

  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("shows a map or photo slot, the places' names in order and a link to directions and parking", async ({
    page,
  }) => {
    await expect(map(page)).toBeVisible();
    await expect(section(page).getByRole("listitem")).toHaveText([
      ramp.name,
      park.name,
    ]);

    const link = section(page).getByRole("link", {
      name: "Fixture directions and parking",
    });
    await expect(link).toHaveAttribute("href", "/where-we-meet");
    await link.click();
    await expect(page).toHaveURL("/where-we-meet");
  });

  test('comes after "Who\'s teaching"', async ({ page }) => {
    const teaching = await box(
      page.getByRole("region", { name: "Fixture who's teaching" }),
    );
    expect((await box(section(page))).y).toBeGreaterThanOrEqual(
      teaching.y + teaching.height,
    );
  });

  test("puts the map beside the places on desktop, and above them on a phone", async ({
    page,
  }, testInfo) => {
    const photo = await box(map(page));
    const names = await box(section(page).getByRole("list"));

    if (onPhone(testInfo.project.name)) {
      expect(names.y).toBeGreaterThanOrEqual(photo.y + photo.height);
      await expectNoSidewaysScrolling(page);
    } else {
      expect(names.x).toBeGreaterThanOrEqual(photo.x + photo.width);
      expect(names.y).toBeLessThan(photo.y + photo.height);
      expect(names.y + names.height).toBeGreaterThan(photo.y);
    }
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await expectPassesAxe(page, '[aria-labelledby="where-we-meet"]');
  });
});

const classPages = [
  { slug: "fishing", place: ramp.name, goesTo: `/where-we-meet#place-${ramp.id}` },
  {
    slug: "running-a-boat",
    place: ramp.name,
    goesTo: `/where-we-meet#place-${ramp.id}`,
  },
  {
    slug: "conservation",
    place: park.name,
    goesTo: `/where-we-meet#place-${park.id}`,
  },
  { slug: "gear", place: "[LOCATION]", goesTo: "/where-we-meet" },
];

test.describe('a class page\'s "Where it meets"', () => {
  function section(page: Page) {
    return page
      .getByRole("main")
      .getByRole("region", { name: "Fixture where it meets" });
  }

  for (const { slug, place, goesTo } of classPages) {
    test(`on /classes/${slug} names ${place === "[LOCATION]" ? "its placeholder, highlighted" : place}, with a link to its directions and parking`, async ({
      page,
    }) => {
      await page.goto(`/classes/${slug}`);

      await expect(section(page)).toContainText(place);
      if (place === "[LOCATION]") {
        expect(await isHighlighted(section(page).locator("mark"))).toBe(true);
      }
      await expect(
        section(page).getByRole("link", { name: "Fixture directions and parking" }),
      ).toHaveAttribute("href", goesTo);
    });
  }

  test('comes after "Who teaches this class"', async ({ page }) => {
    await page.goto("/classes/fishing");

    const teaches = await box(
      page.getByRole("region", { name: "Fixture who teaches this class" }),
    );
    expect((await box(section(page))).y).toBeGreaterThanOrEqual(
      teaches.y + teaches.height,
    );
  });

  test("leads to its place on the Where we meet page", async ({ page }) => {
    await page.goto("/classes/conservation");

    await section(page)
      .getByRole("link", { name: "Fixture directions and parking" })
      .click();
    await expect(page).toHaveURL(`/where-we-meet#place-${park.id}`);
    await expect(
      page.locator(`#place-${park.id}`).getByRole("heading"),
    ).toBeInViewport();
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await page.goto("/classes/gear");
    await expectPassesAxe(page, '[aria-labelledby="where-it-meets"]');
  });
});

test("Where we meet is in the footer, not the menu", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  if (onPhone(testInfo.project.name)) {
    await page.getByRole("button", { name: "Menu" }).click();
  }

  await expect(
    page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Where we meet" }),
  ).toHaveCount(0);
  await expect(
    page
      .getByRole("navigation", { name: "Footer" })
      .getByRole("link", { name: "Where we meet" }),
  ).toHaveAttribute("href", "/where-we-meet");
});
