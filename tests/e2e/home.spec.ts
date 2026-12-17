import AxeBuilder from "@axe-core/playwright";
import {
  expect,
  test,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test";

import { reorderedSubjectsSite, withHomePhotosSite } from "./servers";

// These tests run against the fixture content in tests/fixtures/content,
// where the home page's top photo and door photos are still to come, and
// some against a build of it with those photos filled in (see
// tests/e2e/serve-switches-flipped.ts).

/** What the top photo shows, from the fixture content. */
const topPhoto = "Fixture photo of a fishing class at [LOCATION 1]";

/** The top photo's two shapes in the fixture content, as width over height. */
const topPhotoShape = { phone: 3 / 2, desktop: 3 / 1 };

/** Every door photo's shape in the fixture content: upright. */
const doorPhotoShape = 3 / 4;

const doors = [
  {
    title: "Just me",
    description: "Fixture line for the adults' door.",
    photo: "Fixture photo for the adults' door",
    path: "/classes/adults",
    view: "Fixture classes for adults",
    subjects: ["Running a boat", "Fishing", "Gear"],
  },
  {
    title: "My family",
    description: "Fixture line for the families' door.",
    photo: "Fixture photo for the families' door",
    path: "/classes/families",
    view: "Fixture classes for families",
    // No fixture subject is for families.
    subjects: [],
  },
  {
    title: "My kid",
    description: "Fixture line for the kids' door.",
    photo: "Fixture photo for the kids' door",
    path: "/classes/kids",
    view: "Fixture classes for kids",
    subjects: ["Fishing", "Conservation"],
  },
];

/**
 * The home page with its top photo and door photos still to come, and with
 * them filled in. A photo slot is read aloud by what its photo shows; until
 * there is a photo, its panel says one is to come.
 */
const sites = [
  {
    name: "without photos",
    home: "/",
    photoName: (description: string) => `Photo to come: ${description}`,
  },
  {
    name: "with photos",
    home: `${withHomePhotosSite}/`,
    photoName: (description: string) => description,
  },
];

const onPhone = (testInfo: TestInfo) => testInfo.project.name === "phone";

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error(`${locator} is not on screen`);
  return found;
}

function whosLearning(page: Page) {
  return page.getByRole("region", { name: "Fixture who's learning?" });
}

/** A door's link, by the name it starts with, found in `scope`. */
function doorLink(scope: Page | Locator, title: string) {
  return scope.getByRole("link", { name: new RegExp(`^${title}`) });
}

function door(page: Page, title: string) {
  return doorLink(whosLearning(page), title);
}

/** A door's card on desktop, or its row on a phone. */
function doorCard(page: Page, title: string) {
  // Playwright looks for the `has` locator inside each list item.
  return whosLearning(page)
    .getByRole("listitem")
    .filter({ has: doorLink(page, title) });
}

/** Waits for a photo's file to load. */
async function loaded(photo: Locator) {
  await photo.scrollIntoViewIfNeeded();
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
}

/** Expects two edges to line up, to within a pixel. */
function expectLinedUp(edge: number, other: number) {
  expect(Math.abs(edge - other)).toBeLessThanOrEqual(1);
}

test.describe("the top", () => {
  test("shows the headline and supporting line from content", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Learn to run a boat and fish Tampa Bay",
    );
    await expect(
      page.getByText("Fixture supporting line for classes of up to"),
    ).toBeVisible();
  });

  test("shows a labelled panel in the top photo slot until there is a photo", async ({
    page,
  }) => {
    await page.goto("/");
    const slot = page.getByRole("img", { name: `Photo to come: ${topPhoto}` });
    await expect(slot).toBeVisible();
    await expect(slot).toContainText("Photo to come");
  });

  test("shows the top photo once there is one, read aloud by what it shows", async ({
    page,
  }) => {
    await page.goto(`${withHomePhotosSite}/`);
    const photo = page.getByRole("img", { name: topPhoto, exact: true });
    await expect(photo).toBeVisible();
    await loaded(photo);
  });

  test("the top photo is the first photo to load", async ({ page }) => {
    await page.goto(`${withHomePhotosSite}/`);
    const photo = page.getByRole("img", { name: topPhoto, exact: true });
    await loaded(photo);

    const firstPhotoFile = await page.evaluate(
      () =>
        performance
          .getEntriesByType("resource")
          .map(({ name }) => name)
          .find((name) => new URL(name).pathname === "/_next/image") ?? null,
    );
    expect(firstPhotoFile).toBe(
      await photo.evaluate((img: HTMLImageElement) => img.currentSrc),
    );
  });

  for (const { name, home, photoName } of sites) {
    test.describe(name, () => {
      test.beforeEach(async ({ page }) => {
        await page.goto(home);
      });

      function photo(page: Page) {
        return page.getByRole("img", {
          name: photoName(topPhoto),
          exact: true,
        });
      }

      test("the photo runs edge to edge across the screen, above the headline", async ({
        page,
      }, testInfo) => {
        const top = await box(photo(page));
        const screenWidth = await page.evaluate(
          () => document.documentElement.clientWidth,
        );
        const headline = await box(page.getByRole("heading", { level: 1 }));

        expectLinedUp(top.x, 0);
        expectLinedUp(top.x + top.width, screenWidth);
        if (onPhone(testInfo)) {
          // On a phone the headline's panel sits under the photo.
          expect(headline.y).toBeGreaterThanOrEqual(top.y + top.height);
        } else {
          // On desktop its panel rides up over the photo's bottom edge, but
          // the headline starts in the photo's lower half, so the photo shows.
          expect(headline.y).toBeGreaterThan(top.y + top.height / 2);
        }
      });

      test("the photo is taller on a phone and wide and short on desktop, each shape from content", async ({
        page,
      }, testInfo) => {
        const { width, height } = await box(photo(page));
        const shape = onPhone(testInfo)
          ? topPhotoShape.phone
          : topPhotoShape.desktop;
        expect(width / height).toBeCloseTo(shape, 1);
      });

      test("the headline and its line are left-aligned in the page column, at the reading width", async ({
        page,
      }, testInfo) => {
        // The doors' list spans the page column, as every section does.
        const pageWidth = await box(whosLearning(page).getByRole("list"));
        const headline = page.getByRole("heading", { level: 1 });
        const line = page.getByText(
          "Fixture supporting line for classes of up to",
        );

        // On a phone the words line up with the page column; on desktop they
        // sit inside the headline's panel, which starts there.
        const leftEdge = onPhone(testInfo) ? pageWidth.x : null;
        let firstX: number | null = null;
        for (const words of [headline, line]) {
          const { x, width } = await box(words);
          if (leftEdge !== null) expectLinedUp(x, leftEdge);
          else expect(x).toBeGreaterThan(pageWidth.x);
          if (firstX === null) firstX = x;
          else expectLinedUp(x, firstX);
          expect(width).toBeLessThanOrEqual(pageWidth.width);
          expect(
            await words.evaluate(
              (element) => getComputedStyle(element).textAlign,
            ),
          ).toMatch(/^(start|left)$/);
        }
        expect((await box(line)).y).toBeGreaterThan((await box(headline)).y);
        // On desktop the words stop well short of the photo's far edge.
        if (!onPhone(testInfo)) {
          expect((await box(line)).width).toBeLessThan(pageWidth.width * 0.75);
        }
      });

      test("has no sideways scrolling", async ({ page }) => {
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
      });
    });
  }
});

test.describe("the top, in a short laptop window", () => {
  // A laptop browser with its toolbars and a bar along the bottom of the page.
  test.use({ viewport: { width: 1288, height: 582 } });

  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(onPhone(testInfo), "desktop layout");
    await page.goto(`${withHomePhotosSite}/`);
  });

  test("the photo is shorter, still edge to edge, and the whole headline is on the first screen, with its line starting there", async ({
    page,
  }) => {
    const top = await box(
      page.getByRole("img", { name: topPhoto, exact: true }),
    );
    const line = await box(
      page.getByText("Fixture supporting line for classes of up to"),
    );

    expectLinedUp(top.x, 0);
    expectLinedUp(top.width, 1288);
    expect(top.width / top.height).toBeGreaterThan(topPhotoShape.desktop);
    const headline = await box(page.getByRole("heading", { level: 1 }));
    expect(headline.y + headline.height).toBeLessThanOrEqual(582);
    // A long line, as the fixture's is, may run on past the first screen.
    expect(line.y).toBeLessThan(582);
  });
});

for (const placeholder of ["[GROUP SIZE]", "[LOCATION 1]"]) {
  test(`highlights the placeholder ${placeholder} so nobody mistakes it for real content`, async ({
    page,
  }) => {
    await page.goto("/");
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
  await page.goto("/");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Fixture description of the school for link previews.",
  );
});

test("is marked do not index while the site settings hide it from search", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
});

test.describe("who's learning", () => {
  test.describe("doors", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/");
    });

    test("shows the three doors with their titles and one-line descriptions", async ({
      page,
    }) => {
      for (const { title, description } of doors) {
        await expect(door(page, title)).toContainText(title);
        await expect(door(page, title)).toContainText(description);
      }
    });

    test('the "My kid" door gives the age range from content', async ({
      page,
    }) => {
      await expect(door(page, "My kid")).toContainText("Ages 7 to 12");
    });

    for (const { title, path, view, subjects } of doors) {
      test(`"${title}" opens the classes list for that group`, async ({
        page,
      }) => {
        await door(page, title).click();

        await expect(page).toHaveURL(path);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(view);
        await expect(
          page.getByRole("main").getByRole("heading", { level: 2 }),
        ).toHaveText(subjects);
      });
    }

    test("each door is one link", async ({ page }) => {
      for (const { title } of doors) {
        await expect(doorCard(page, title).getByRole("link")).toHaveCount(1);
      }
    });

    test('"See all dates" is a text link under the doors, to the sign-up platform', async ({
      page,
    }) => {
      const seeAllDates = whosLearning(page).getByRole("link", {
        name: "See all dates",
      });
      await expect(seeAllDates).toHaveAttribute(
        "href",
        "https://signup.example.com/fixture-school",
      );

      const list = await box(whosLearning(page).getByRole("list"));
      expect((await box(seeAllDates)).y).toBeGreaterThanOrEqual(
        list.y + list.height,
      );
    });

    test('shows a "Photo to come" panel on each door until it has a photo, saying what it will show on desktop', async ({
      page,
    }, testInfo) => {
      for (const { title, photo } of doors) {
        const slot = doorCard(page, title).getByRole("img", {
          name: `Photo to come: ${photo}`,
        });
        await expect(slot).toBeVisible();
        await expect(slot.getByText("Photo to come")).toBeVisible();
        // A phone's small photo beside the words has no room to say it.
        await expect(slot.getByText(photo)).toBeVisible({
          visible: !onPhone(testInfo),
        });
      }
    });
  });

  test("shows each door's photo once it has one, read aloud by what it shows", async ({
    page,
  }) => {
    await page.goto(`${withHomePhotosSite}/`);
    for (const { title, photo } of doors) {
      const shown = doorCard(page, title).getByRole("img", {
        name: photo,
        exact: true,
      });
      await expect(shown).toBeVisible();
      await loaded(shown);
    }
  });

  for (const { name, home, photoName } of sites) {
    test.describe(name, () => {
      test.beforeEach(async ({ page }) => {
        await page.goto(home);
      });

      function photo(page: Page, door: (typeof doors)[number]) {
        return doorCard(page, door.title).getByRole("img", {
          name: photoName(door.photo),
          exact: true,
        });
      }

      /** Where each door's card, photo and name are on screen, in order. */
      async function doorBoxes(page: Page) {
        const found = [];
        for (const each of doors) {
          const card = doorCard(page, each.title);
          found.push({
            card: await box(card),
            photo: await box(photo(page, each)),
            title: await box(card.getByText(each.title, { exact: true })),
          });
        }
        return found;
      }

      test("on desktop, three cards side by side, each an upright photo above the door's name and line", async ({
        page,
      }, testInfo) => {
        test.skip(onPhone(testInfo), "desktop layout");

        const found = await doorBoxes(page);
        for (const { card, photo: shown, title } of found) {
          expect(shown.x).toBeGreaterThanOrEqual(card.x);
          expect(shown.x + shown.width).toBeLessThanOrEqual(
            card.x + card.width,
          );
          expect(title.y).toBeGreaterThanOrEqual(shown.y + shown.height);
          expect(shown.width / shown.height).toBeCloseTo(doorPhotoShape, 1);
        }
        const cards = found.map(({ card }) => card);
        expect(new Set(cards.map(({ y }) => y)).size).toBe(1);
        const lefts = cards.map(({ x }) => x);
        expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
      });

      test("on a phone, three rows, each a small photo beside the door's name and line, together shorter than the screen", async ({
        page,
      }, testInfo) => {
        test.skip(!onPhone(testInfo), "phone layout");

        const found = await doorBoxes(page);
        for (const { card: row, photo: shown, title } of found) {
          expect(title.x).toBeGreaterThanOrEqual(shown.x + shown.width);
          expect(title.y).toBeLessThan(shown.y + shown.height);
          expect(title.y + title.height).toBeGreaterThan(shown.y);
          expect(shown.width).toBeLessThan(row.width / 3);
          expect(shown.width / shown.height).toBeCloseTo(doorPhotoShape, 1);
        }
        const rows = found.map(({ card }) => card);
        const tops = rows.map(({ y }) => y);
        expect(tops).toEqual([...tops].sort((a, b) => a - b));
        expect(new Set(tops).size).toBe(tops.length);

        const first = rows[0];
        const last = rows[rows.length - 1];
        expect(last.y + last.height - first.y).toBeLessThan(
          page.viewportSize()!.height,
        );
      });

      test("tapping a door's photo opens that group's classes too", async ({
        page,
      }) => {
        const family = doors[1];
        await photo(page, family).scrollIntoViewIfNeeded();
        const { x, y, width, height } = await box(photo(page, family));

        // A real tap on the photo, not on the link: the link is stretched over it.
        await page.mouse.click(x + width / 2, y + height / 2);
        await expect(page).toHaveURL(new RegExp(`${family.path}$`));
      });
    });
  }
});

/** Every subject in the fixture content, in its order there. */
const subjects = [
  { name: "Running a boat", path: "/classes/running-a-boat" },
  { name: "Fishing", path: "/classes/fishing" },
  { name: "Conservation", path: "/classes/conservation" },
  { name: "Gear", path: "/classes/gear" },
];

/** What a subject's photo shows, from the fixture content. */
function subjectPhoto(name: string) {
  return `Fixture photo for ${name.toLowerCase()}`;
}

test.describe("every photo at the top and in What we teach asks for a file that fits where it is shown", () => {
  test("at this size", async ({ page }) => {
    await expectPhotosFit(page);
  });

  test.describe("just past the desktop breakpoint", () => {
    // Just wider than --breakpoint-desktop (60rem), where the page is
    // narrower than its widest.
    test.use({ viewport: { width: 976, height: 800 } });

    test("on desktop", async ({ page }, testInfo) => {
      test.skip(onPhone(testInfo), "desktop layout");
      await expectPhotosFit(page);
    });
  });
});

async function expectPhotosFit(page: Page) {
  // The home page photos and the subjects' photos are filled in on the same
  // site, with the subjects in another order there.
  expect(reorderedSubjectsSite).toBe(withHomePhotosSite);
  await page.goto(`${withHomePhotosSite}/`);
  const photos = [
    page.getByRole("img", { name: topPhoto, exact: true }),
    ...doors.map(({ photo }) =>
      page.getByRole("img", { name: photo, exact: true }),
    ),
    ...subjects.map(({ name }) =>
      page.getByRole("img", { name: subjectPhoto(name), exact: true }),
    ),
  ];
  for (const photo of photos) {
    await loaded(photo);
    const { shown, asked } = await photo.evaluate((img: HTMLImageElement) => ({
      // Screen pixels across the photo.
      shown: img.getBoundingClientRect().width * devicePixelRatio,
      // The width of the file it loaded, from the sizes the site offers.
      asked: Number(new URL(img.currentSrc).searchParams.get("w")),
    }));
    // The browser picks a file by how wide the page says the photo shows.
    // On a sharp screen it may take the next smaller file, if it is close.
    expect(asked, String(photo)).toBeGreaterThanOrEqual(shown * 0.7);
    expect(asked, String(photo)).toBeLessThanOrEqual(shown * 2);
  }
}

test.describe("what we teach", () => {
  function section(page: Page) {
    return page.getByRole("region", { name: "Fixture what we teach" });
  }

  /** A subject's link, on its name. */
  function subjectLink(page: Page, name: string) {
    return section(page).getByRole("link", { name, exact: true });
  }

  /** A subject's item: its photo, name and line. */
  function item(page: Page, name: string) {
    // Playwright looks for the `has` locator inside each list item.
    return section(page)
      .getByRole("listitem")
      .filter({ has: page.getByRole("link", { name, exact: true }) });
  }

  /** Where a subject's item, photo and name are on screen. */
  async function subjectBoxes(page: Page, name: string) {
    return {
      item: await box(item(page, name)),
      photo: await box(item(page, name).getByRole("img")),
      name: await box(subjectLink(page, name)),
    };
  }

  /** The section's width, which its heading spans. */
  async function sectionWidth(page: Page) {
    return (await box(section(page).getByRole("heading", { level: 2 }))).width;
  }

  test.describe("in the fixture content's order", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/");
    });

    test("shows every subject in content order with its photo slot, name and one line, linking to its page", async ({
      page,
    }) => {
      await expect(section(page).getByRole("heading", { level: 3 })).toHaveText(
        subjects.map(({ name }) => name),
      );

      for (const { name, path } of subjects) {
        await expect(subjectLink(page, name)).toHaveAttribute("href", path);
        await expect(
          item(page, name).getByText(
            `Fixture line about ${name.toLowerCase()}.`,
          ),
        ).toBeVisible();
        await expect(
          item(page, name).getByRole("img", {
            name: `Photo to come: ${subjectPhoto(name)}`,
          }),
        ).toBeVisible();
      }
    });

    for (const { name, path } of [subjects[0], subjects[3]]) {
      test(`tapping ${name}'s photo opens its page too`, async ({ page }) => {
        const photo = item(page, name).getByRole("img");
        await photo.scrollIntoViewIfNeeded();
        const { x, y, width, height } = await box(photo);

        // A real tap on the photo, not on the link: the link is stretched over it.
        await page.mouse.click(x + width / 2, y + height / 2);
        await expect(page).toHaveURL(path);
      });
    }

    test("on desktop, the first subject leads with a large photo taking about half the row, and the others sit beside it as rows, each a small photo beside its name", async ({
      page,
    }, testInfo) => {
      test.skip(onPhone(testInfo), "desktop layout");

      const [lead, ...others] = subjects;
      const leading = await subjectBoxes(page, lead.name);
      const width = await sectionWidth(page);
      expect(leading.photo.width / width).toBeGreaterThan(0.4);
      expect(leading.photo.width / width).toBeLessThan(0.6);
      expect(leading.name.y).toBeGreaterThanOrEqual(
        leading.photo.y + leading.photo.height,
      );

      const rows = [];
      for (const { name } of others) rows.push(await subjectBoxes(page, name));
      for (const row of rows) {
        expect(row.item.x).toBeGreaterThanOrEqual(
          leading.item.x + leading.item.width,
        );
        expect(row.photo.width).toBeLessThan(leading.photo.width / 2);
        expect(row.name.x).toBeGreaterThanOrEqual(
          row.photo.x + row.photo.width,
        );
        expect(row.name.y).toBeLessThan(row.photo.y + row.photo.height);
      }
      // One under another, the first level with the top of the lead.
      const tops = rows.map(({ item: each }) => each.y);
      expect(tops).toEqual([...tops].sort((a, b) => a - b));
      expect(new Set(tops).size).toBe(tops.length);
      expectLinedUp(tops[0], leading.item.y);
    });

    test("on a phone, the first subject leads across the screen, then the others follow as rows, each a small photo beside its name", async ({
      page,
    }, testInfo) => {
      test.skip(!onPhone(testInfo), "phone layout");

      const [lead, ...others] = subjects;
      const leading = await subjectBoxes(page, lead.name);
      expectLinedUp(leading.photo.width, await sectionWidth(page));
      expect(leading.name.y).toBeGreaterThanOrEqual(
        leading.photo.y + leading.photo.height,
      );

      let above = leading.item;
      for (const { name } of others) {
        const row = await subjectBoxes(page, name);
        expect(row.item.y).toBeGreaterThanOrEqual(above.y + above.height);
        expect(row.photo.width).toBeLessThan(row.item.width / 3);
        expect(row.name.x).toBeGreaterThanOrEqual(
          row.photo.x + row.photo.width,
        );
        expect(row.name.y).toBeLessThan(row.photo.y + row.photo.height);
        above = row.item;
      }

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });

  test("changing the order in content changes which subject leads", async ({
    page,
  }) => {
    // Fishing is first there, then Running a boat, Conservation and Gear.
    await page.goto(`${reorderedSubjectsSite}/`);

    await expect(section(page).getByRole("heading", { level: 3 })).toHaveText([
      "Fishing",
      "Running a boat",
      "Conservation",
      "Gear",
    ]);
    const fishing = await box(item(page, "Fishing").getByRole("img"));
    for (const name of ["Running a boat", "Conservation", "Gear"]) {
      const other = await box(item(page, name).getByRole("img"));
      expect(fishing.width).toBeGreaterThan(other.width * 2);
    }
  });
});

test("runs: the top, What we teach, Who's teaching, Levels, Fishing reports and the closing section, and nothing after it", async ({
  page,
}) => {
  await page.goto("/");
  const main = page.getByRole("main");

  // Each section's heading, then the box beside the closing section's questions.
  await expect(main.getByRole("heading", { level: 2 })).toHaveText([
    "Fixture who's learning?",
    "Fixture what we teach",
    "Fixture who's teaching",
    "Fixture levels",
    "Fixture fishing report",
    "Fixture common questions",
    "Fixture pick a date",
  ]);

  const sections = [
    "Fixture who's learning?",
    "Fixture what we teach",
    "Fixture who's teaching",
    "Fixture levels",
    "Fixture fishing report",
    "Fixture common questions",
  ].map((name) => main.getByRole("region", { name }));
  let above = await box(sections[0]);
  for (const next of sections.slice(1)) {
    const below = await box(next);
    expect(below.y).toBeGreaterThanOrEqual(above.y + above.height - 1);
    above = below;
  }
  // The closing section is last.
  const pageEnd = await box(main);
  expect(above.y + above.height).toBeGreaterThanOrEqual(
    pageEnd.y + pageEnd.height - 1,
  );
});

for (const { name, home } of sites) {
  test(`passes the automated accessibility scan, ${name}`, async ({ page }) => {
    await page.goto(home);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
}
