import AxeBuilder from "@axe-core/playwright";
import {
  expect,
  test,
  type Locator,
  type Page,
  type Route,
} from "@playwright/test";

import { emailCaptureOffSite } from "./servers";

// These tests run against the fixture content in tests/fixtures/content,
// which switches email capture on, and against a build of it with email
// capture switched off (see tests/e2e/serve-switches-flipped.ts). The
// handler the form sends to is stubbed here; tests/e2e/email-signup.spec.ts
// tests the handler itself. tests/e2e/questions.spec.ts tests the questions
// in the closing section.

const signUpUrl = "https://signup.example.com/fixture-school";
const confirmation = "Fixture thanks, we'll email you about new dates.";
const failure = "Fixture sorry, that didn't work. Please try again.";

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

/** The section that closes the home page, named by its questions' heading. */
function closingSection(page: Page) {
  return page.getByRole("region", { name: "Fixture common questions" });
}

/** The featured questions, on one side of the closing section. */
function questions(page: Page) {
  return closingSection(page).locator("details");
}

/** The box beside the questions, under the "Pick a date" heading. */
function dateBox(page: Page) {
  return closingSection(page).getByRole("group", {
    name: "Fixture pick a date",
  });
}

function emailCapture(page: Page) {
  return dateBox(page).getByRole("group", {
    name: "Fixture hear about new dates",
  });
}

function emailField(page: Page) {
  return emailCapture(page).getByLabel("Fixture email address");
}

function sendButton(page: Page) {
  return emailCapture(page).getByRole("button", { name: "Email me new dates" });
}

/** "Text or call" and the school's number, from the fixture site settings. */
function textOrCall(page: Page) {
  return dateBox(page).getByText("Text or call (813) 555-0100", {
    exact: true,
  });
}

/** Stubs the handler the form sends to, answering with `status`, and keeps what was sent to it. */
async function stubHandler(page: Page, status: number) {
  const sent: unknown[] = [];
  await page.route("**/api/email-signup", async (route: Route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status, json: status < 400 ? {} : { error: "No." } });
  });
  return sent;
}

async function expectPassesAxe(page: Page, selector: string) {
  const results = await new AxeBuilder({ page })
    .include(selector)
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
}

test.describe("the home page's closing section", () => {
  for (const [server, site] of [
    ["with email capture on", ""],
    ["with email capture off", emailCaptureOffSite],
  ]) {
    test.describe(server, () => {
      test.beforeEach(async ({ page }) => {
        await page.goto(`${site}/`);
      });

      test('holds the box: the "Pick a date" words, the "See all dates" button to the sign-up platform, and "Text or call" with the school\'s number', async ({
        page,
      }) => {
        await expect(
          dateBox(page).getByRole("heading", { level: 2 }),
        ).toHaveText("Fixture pick a date");
        await expect(
          dateBox(page).getByText("Fixture line about picking a date."),
        ).toBeVisible();
        await expect(
          dateBox(page).getByRole("link", { name: "See all dates" }),
        ).toHaveAttribute("href", signUpUrl);
        await expect(textOrCall(page)).toBeVisible();
        await expect(
          dateBox(page).getByRole("link", { name: "Call (813) 555-0100" }),
        ).toHaveAttribute("href", "tel:+18135550100");
        await expect(
          dateBox(page).getByRole("link", { name: "Text (813) 555-0100" }),
        ).toHaveAttribute("href", "sms:+18135550100");
      });

      test("puts the four featured questions on one side and the box beside them on desktop, and the box after them on a phone", async ({
        page,
      }, testInfo) => {
        await expect(questions(page)).toHaveCount(4);
        const list = await box(
          closingSection(page)
            .getByRole("list")
            // Playwright looks for the `has` locator inside each list.
            .filter({ has: page.locator("details") }),
        );
        const dates = await box(dateBox(page));

        if (onPhone(testInfo.project.name)) {
          expect(dates.y).toBeGreaterThanOrEqual(list.y + list.height);
          await expectNoSidewaysScrolling(page);
        } else {
          expect(dates.x).toBeGreaterThanOrEqual(list.x + list.width);
          // Level with the top of the questions' side.
          const heading = await box(
            closingSection(page).getByRole("heading", {
              name: "Fixture common questions",
            }),
          );
          expect(Math.abs(dates.y - heading.y)).toBeLessThanOrEqual(1);
        }
      });

      test("closes the page: nothing in the page comes after it", async ({
        page,
      }) => {
        const main = await box(page.getByRole("main"));
        const closing = await box(closingSection(page));
        expect(closing.y + closing.height).toBeGreaterThanOrEqual(
          main.y + main.height - 1,
        );
      });

      test('"Pick a date" and "Where we meet" are no longer sections of the page', async ({
        page,
      }) => {
        const main = page.getByRole("main");
        await expect(
          main.getByRole("region", { name: "Fixture pick a date" }),
        ).toHaveCount(0);
        await expect(
          main.getByRole("region", { name: "Fixture where we meet" }),
        ).toHaveCount(0);
        await expect(main).not.toContainText("Fixture where we meet");
        await expect(main).not.toContainText("Fixture directions and parking");
      });
    });
  }

  test('in the box, the words come first, then the button, the email form and "Text or call"', async ({
    page,
  }) => {
    await page.goto("/");

    await expectInOrder([
      dateBox(page).getByRole("heading", { name: "Fixture pick a date" }),
      dateBox(page).getByText("Fixture line about picking a date."),
      dateBox(page).getByRole("link", { name: "See all dates" }),
      emailCapture(page).getByRole("heading", {
        name: "Fixture hear about new dates",
      }),
      emailField(page),
      textOrCall(page),
    ]);
  });

  test("passes the automated accessibility scan", async ({ page }) => {
    await page.goto("/");
    await expectPassesAxe(page, '[aria-labelledby="common-questions"]');
  });
});

test.describe("email capture, switched off", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${emailCaptureOffSite}/`);
  });

  test("shows nothing at all", async ({ page }) => {
    await expect(dateBox(page)).toBeVisible();
    await expect(emailCapture(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Email me new dates" })).toHaveCount(0);
    await expect(page.locator("form, input")).toHaveCount(0);
    await expect(
      page.getByText("Fixture line about leaving an email when no date works."),
    ).toHaveCount(0);
  });
});

test.describe("email capture, switched on", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("shows a labelled email field, the button and the privacy and unsubscribe line from content", async ({
    page,
  }) => {
    await expect(
      emailCapture(page).getByRole("heading", { level: 3 }),
    ).toHaveText("Fixture hear about new dates");
    await expect(
      emailCapture(page).getByText(
        "Fixture line about leaving an email when no date works.",
      ),
    ).toBeVisible();
    await expect(emailField(page)).toBeVisible();
    await expect(emailField(page)).toHaveAttribute("type", "email");
    await expect(emailField(page)).toHaveAttribute("autocomplete", "email");
    await expect(sendButton(page)).toBeVisible();
    await expect(
      emailCapture(page).getByText(
        "Fixture line about how we use your email and how to unsubscribe, from [ATTORNEY].",
      ),
    ).toBeVisible();
  });

  test("the email field is described by the privacy and unsubscribe line", async ({
    page,
  }) => {
    await expect(emailField(page)).toHaveAccessibleDescription(
      "Fixture line about how we use your email and how to unsubscribe, from [ATTORNEY].",
    );
  });

  test("links to the privacy policy", async ({ page }) => {
    await emailCapture(page)
      .getByRole("link", { name: "Fixture privacy policy" })
      .click();

    await expect(page).toHaveURL("/policies#privacy");
    await expect(
      page.getByRole("heading", { name: "Fixture privacy" }),
    ).toBeInViewport();
  });

  test("asks for an email address only, with no phone number field", async ({
    page,
  }) => {
    await expect(emailCapture(page).getByRole("textbox")).toHaveCount(1);
    await expect(emailCapture(page).locator("input")).toHaveCount(1);
    await expect(page.locator('input[type="tel"]')).toHaveCount(0);
  });

  test("sends the email address to the handler and confirms it clearly", async ({
    page,
  }) => {
    const sent = await stubHandler(page, 200);

    await emailField(page).fill("someone@example.com");
    await sendButton(page).click();

    await expect(emailCapture(page).getByRole("status")).toHaveText(
      confirmation,
    );
    expect(sent).toEqual([{ email: "someone@example.com" }]);
    await expect(emailField(page)).toHaveValue("");
    await expect(emailCapture(page).getByRole("alert")).toHaveText("");
  });

  test("says clearly when the handler fails, and keeps the address to try again", async ({
    page,
  }) => {
    await stubHandler(page, 500);

    await emailField(page).fill("someone@example.com");
    await sendButton(page).click();

    await expect(emailCapture(page).getByRole("alert")).toHaveText(failure);
    await expect(emailCapture(page).getByRole("status")).toHaveText("");
    await expect(emailField(page)).toHaveValue("someone@example.com");
  });

  test("says clearly when the handler can't be reached", async ({ page }) => {
    await page.route("**/api/email-signup", (route) => route.abort());

    await emailField(page).fill("someone@example.com");
    await sendButton(page).click();

    await expect(emailCapture(page).getByRole("alert")).toHaveText(failure);
  });

  test("a second try after a failure can succeed", async ({ page }) => {
    let status = 500;
    await page.route("**/api/email-signup", (route) =>
      route.fulfill({ status, json: {} }),
    );

    await emailField(page).fill("someone@example.com");
    await sendButton(page).click();
    await expect(emailCapture(page).getByRole("alert")).toHaveText(failure);

    status = 200;
    await sendButton(page).click();
    await expect(emailCapture(page).getByRole("status")).toHaveText(
      confirmation,
    );
    await expect(emailCapture(page).getByRole("alert")).toHaveText("");
  });

  test("sends nothing until the field holds an email address", async ({
    page,
  }) => {
    const sent = await stubHandler(page, 200);

    await sendButton(page).click();
    await emailField(page).fill("not an email address");
    await sendButton(page).click();
    // Browsers take this as an email address; the handler doesn't, as there
    // is no dot in its domain, so the form mustn't send it either.
    await emailField(page).fill("someone@localhost");
    await sendButton(page).click();

    await expect(emailField(page)).toBeFocused();
    expect(sent).toEqual([]);
    await expect(emailCapture(page).getByRole("status")).toHaveText("");
  });

  test("works by keyboard: Enter in the field sends it", async ({ page }) => {
    const sent = await stubHandler(page, 200);

    await emailField(page).focus();
    await page.keyboard.type("keyboard@example.com");
    await page.keyboard.press("Enter");

    await expect(emailCapture(page).getByRole("status")).toHaveText(
      confirmation,
    );
    expect(sent).toEqual([{ email: "keyboard@example.com" }]);
  });

  test('sits in the box, under the "See all dates" button, at every size', async ({
    page,
  }, testInfo) => {
    const button = await box(
      dateBox(page).getByRole("link", { name: "See all dates" }),
    );
    const capture = await box(emailCapture(page));
    const dates = await box(dateBox(page));

    expect(capture.y).toBeGreaterThanOrEqual(button.y + button.height);
    expect(capture.x).toBeGreaterThanOrEqual(dates.x);
    expect(capture.x + capture.width).toBeLessThanOrEqual(dates.x + dates.width);
    if (onPhone(testInfo.project.name)) await expectNoSidewaysScrolling(page);
  });

  test("passes the automated accessibility scan, before and after sending", async ({
    page,
  }) => {
    await expectPassesAxe(page, '[aria-labelledby="email-capture"]');

    await stubHandler(page, 200);
    await emailField(page).fill("someone@example.com");
    await sendButton(page).click();
    await expect(emailCapture(page).getByRole("status")).toHaveText(
      confirmation,
    );
    await expectPassesAxe(page, '[aria-labelledby="email-capture"]');
  });
});
