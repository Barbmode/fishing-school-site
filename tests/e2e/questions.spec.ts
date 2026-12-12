import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

// These tests run against the fixture questions in
// tests/fixtures/content/questions.yaml: six questions in three topics.
const topics = [
  {
    topic: "Fixture first topic",
    questions: [
      "Fixture question one, about fishing?",
      "Fixture question two?",
    ],
  },
  {
    topic: "Fixture second topic",
    questions: [
      "Fixture question three?",
      "Fixture question four, about fishing?",
      "Fixture question five, about gear?",
    ],
  },
  { topic: "Fixture third topic", questions: ["Fixture question six?"] },
];

/** The featured questions, in file order across the topics. */
const featured = [
  "Fixture question one, about fishing?",
  "Fixture question three?",
  "Fixture question five, about gear?",
  "Fixture question six?",
];

/** Each class page's questions; the other subjects have none. */
const classQuestions = [
  {
    slug: "fishing",
    questions: [
      "Fixture question one, about fishing?",
      "Fixture question four, about fishing?",
    ],
  },
  { slug: "gear", questions: ["Fixture question five, about gear?"] },
];
const subjectsWithNoQuestions = ["running-a-boat", "conservation"];

const allQuestionsLink = "Fixture all questions";
const scanTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

const onPhone = (projectName: string) => projectName === "phone";

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error(`${locator} is not on screen`);
  return found;
}

function commonQuestions(page: Page) {
  return page.getByRole("region", { name: "Fixture common questions" });
}

function classQuestionsSection(page: Page) {
  return page
    .getByRole("main")
    .getByRole("region", { name: "Fixture questions about this class" });
}

/** The questions in a section, as their visitors see them: the line you open. */
function summaries(scope: Locator) {
  return scope.locator("summary");
}

/** One question, with its answer, by the question's words. */
function question(scope: Locator, words: string) {
  return scope
    .locator("details")
    .filter({ has: scope.page().locator("summary", { hasText: words }) });
}

/** Opens every question in a section, so a scan checks the answers too. */
async function openAll(scope: Locator) {
  for (const summary of await summaries(scope).all()) await summary.click();
}

test.describe("the home page's common questions", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("shows the four featured questions, in file order across topics", async ({
    page,
  }) => {
    await expect(summaries(commonQuestions(page))).toHaveText(featured);
  });

  test("comes after what we teach", async ({ page }) => {
    const teach = await box(
      page.getByRole("region", { name: "Fixture what we teach" }),
    );
    const questions = await box(commonQuestions(page));
    expect(questions.y).toBeGreaterThanOrEqual(teach.y + teach.height);
  });

  test("links to all the questions", async ({ page }) => {
    const link = commonQuestions(page).getByRole("link", {
      name: allQuestionsLink,
    });
    await expect(link).toHaveAttribute("href", "/questions");

    await link.click();
    await expect(page).toHaveURL("/questions");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Fixture questions",
    );
  });

  test("puts the heading beside the list on desktop and above it on a phone", async ({
    page,
  }, testInfo) => {
    const heading = await box(
      commonQuestions(page).getByRole("heading", { level: 2 }),
    );
    const list = await box(commonQuestions(page).getByRole("list"));

    if (onPhone(testInfo.project.name)) {
      expect(heading.y + heading.height).toBeLessThanOrEqual(list.y);
    } else {
      expect(list.x).toBeGreaterThanOrEqual(heading.x + heading.width);
      // Level with each other at the top.
      expect(heading.y).toBeLessThan(list.y + list.height);
      expect(Math.abs(heading.y - list.y)).toBeLessThan(heading.height);
    }
  });

  test("passes the automated accessibility scan, with the answers open", async ({
    page,
  }) => {
    await openAll(commonQuestions(page));
    const results = await new AxeBuilder({ page })
      .include('[aria-labelledby="common-questions"]')
      .withTags(scanTags)
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("the questions page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/questions");
  });

  test("has its title from content", async ({ page }) => {
    await expect(page).toHaveTitle(
      "Fixture questions | Fixture Fishing School",
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Fixture questions",
    );
  });

  test("shows every question, grouped by topic, in file order", async ({
    page,
  }) => {
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 2 })).toHaveText(
      topics.map(({ topic }) => topic),
    );
    for (const { topic, questions } of topics) {
      await expect(
        summaries(main.getByRole("region", { name: topic })),
      ).toHaveText(questions);
    }
  });

  test("starts with every answer closed", async ({ page }) => {
    await expect(page.locator("details[open]")).toHaveCount(0);
    await expect(page.getByText("Fixture answer one.")).toBeHidden();
  });

  test("opens and closes a question when it is tapped or clicked", async ({
    page,
  }) => {
    const one = question(page.getByRole("main"), "Fixture question one");
    await one.locator("summary").click();
    await expect(one).toHaveJSProperty("open", true);
    await expect(one.getByText("Fixture answer one.")).toBeVisible();

    await one.locator("summary").click();
    await expect(one).toHaveJSProperty("open", false);
    await expect(one.getByText("Fixture answer one.")).toBeHidden();
  });

  test("reaches, opens and closes questions by keyboard", async ({ page }) => {
    const main = page.getByRole("main");
    const one = question(main, "Fixture question one");
    const two = question(main, "Fixture question two");

    // Tab goes from one question to the next.
    await one.locator("summary").focus();
    await page.keyboard.press("Tab");
    await expect(two.locator("summary")).toBeFocused();

    // Enter opens it and closes it again.
    await page.keyboard.press("Enter");
    await expect(two).toHaveJSProperty("open", true);
    await expect(
      two.getByText("Fixture answer two, first paragraph."),
    ).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(two).toHaveJSProperty("open", false);

    // So does Space, and Shift+Tab goes back to the question before.
    await page.keyboard.press("Shift+Tab");
    await expect(one.locator("summary")).toBeFocused();
    await page.keyboard.press(" ");
    await expect(one).toHaveJSProperty("open", true);
    await expect(one.getByText("Fixture answer one.")).toBeVisible();
  });

  test("shows the focus mark on a question reached by keyboard", async ({
    page,
  }) => {
    const one = question(page.getByRole("main"), "Fixture question one");
    await one.locator("summary").focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");

    await expect(one.locator("summary")).toBeFocused();
    const outline = await one
      .locator("summary")
      .evaluate((summary) => getComputedStyle(summary).outlineStyle);
    expect(outline).toBe("solid");
  });

  test("shows an answer's paragraphs as paragraphs", async ({ page }) => {
    const two = question(page.getByRole("main"), "Fixture question two");
    await two.locator("summary").click();

    await expect(two.locator("p")).toHaveText([
      "Fixture answer two, first paragraph.",
      "Fixture answer two, second paragraph.",
    ]);
  });

  test("highlights a placeholder in an answer", async ({ page }) => {
    const three = question(page.getByRole("main"), "Fixture question three");
    await three.locator("summary").click();

    await expect(three.locator("mark")).toHaveText("[ANSWER OWNER]");
  });

  test("each question is big enough to tap", async ({ page }) => {
    for (const summary of await summaries(page.getByRole("main")).all()) {
      const { width, height } = await box(summary);
      expect(height).toBeGreaterThanOrEqual(44);
      expect(width).toBeGreaterThanOrEqual(44);
    }
  });

  test("fits a phone's screen with no sideways scrolling", async ({
    page,
  }, testInfo) => {
    test.skip(!onPhone(testInfo.project.name), "phone layout");
    await openAll(page.getByRole("main"));

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("passes the automated accessibility scan, with the answers open", async ({
    page,
  }) => {
    await openAll(page.getByRole("main"));
    const results = await new AxeBuilder({ page }).withTags(scanTags).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("a class page's questions", () => {
  for (const { slug, questions } of classQuestions) {
    test(`the ${slug} page shows the questions about it, with a link to all questions`, async ({
      page,
    }) => {
      await page.goto(`/classes/${slug}`);

      await expect(summaries(classQuestionsSection(page))).toHaveText(questions);
      await expect(
        classQuestionsSection(page).getByRole("link", { name: allQuestionsLink }),
      ).toHaveAttribute("href", "/questions");
    });
  }

  for (const slug of subjectsWithNoQuestions) {
    test(`the ${slug} page, with no questions about it, leaves the section out`, async ({
      page,
    }) => {
      await page.goto(`/classes/${slug}`);

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(classQuestionsSection(page)).toHaveCount(0);
      await expect(page.locator("summary")).toHaveCount(0);
    });
  }

  test("come after pick your class", async ({ page }) => {
    await page.goto("/classes/fishing");
    const pick = await box(
      page.getByRole("region", { name: "Fixture pick your class" }),
    );
    const questions = await box(classQuestionsSection(page));
    expect(questions.y).toBeGreaterThanOrEqual(pick.y + pick.height);
  });

  test("open by keyboard", async ({ page }) => {
    await page.goto("/classes/fishing");
    const four = question(classQuestionsSection(page), "Fixture question four");

    await four.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(four).toHaveJSProperty("open", true);
    await expect(four.getByText("Fixture answer four.")).toBeVisible();
  });

  test("pass the automated accessibility scan, with the answers open", async ({
    page,
  }) => {
    await page.goto("/classes/fishing");
    await openAll(classQuestionsSection(page));
    const results = await new AxeBuilder({ page })
      .include('[aria-labelledby="questions-about-this-class"]')
      .withTags(scanTags)
      .analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("navigation", () => {
  test("the menu links to the questions page", async ({ page }, testInfo) => {
    await page.goto("/");
    if (onPhone(testInfo.project.name)) {
      await page.getByRole("button", { name: "Menu" }).click();
    }
    const link = page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Questions" });

    await expect(link).toHaveAttribute("href", "/questions");
    await link.click();
    await expect(page).toHaveURL("/questions");
  });

  test("the footer links to the questions page", async ({ page }) => {
    await page.goto("/");
    await expect(
      page
        .getByRole("navigation", { name: "Footer" })
        .getByRole("link", { name: "Questions" }),
    ).toHaveAttribute("href", "/questions");
  });
});
