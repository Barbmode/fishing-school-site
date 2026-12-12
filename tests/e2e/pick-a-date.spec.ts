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
// tests the handler itself.

const signUpUrl = "https://signup.example.com/fixture-school";
const confirmation = "Fixture thanks, we'll email you about new dates.";
const failure = "Fixture sorry, that didn't work. Please try again.";

const onPhone = (projectName: string) => projectName === "phone";

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error(`${locator} is not on screen`);
  return found;
}

function pickADate(page: Page) {
  return page.getByRole("region", { name: "Fixture pick a date" });
}

function emailCapture(page: Page) {
  return page.getByRole("region", { name: "Fixture hear about new dates" });
}

function emailField(page: Page) {
  return emailCapture(page).getByLabel("Fixture email address");
}

function sendButton(page: Page) {
  return emailCapture(page).getByRole("button", { name: "Email me new dates" });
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

test.describe('the home page\'s "Pick a date"', () => {
  for (const [server, site] of [
    ["with email capture on", ""],
    ["with email capture off", emailCaptureOffSite],
  ]) {
    test(`${server}, shows one line and the "See all dates" button to the sign-up platform`, async ({
      page,
    }) => {
      await page.goto(`${site}/`);

      await expect(
        pickADate(page).getByRole("heading", { level: 2 }),
      ).toHaveText("Fixture pick a date");
      await expect(
        pickADate(page).getByText("Fixture line about picking a date."),
      ).toBeVisible();
      await expect(
        pickADate(page).getByRole("link", { name: "See all dates" }),
      ).toHaveAttribute("href", signUpUrl);
    });
  }

  test("comes after the common questions", async ({ page }) => {
    await page.goto("/");

    const questions = await box(
      page.getByRole("region", { name: "Fixture common questions" }),
    );
    expect((await box(pickADate(page))).y).toBeGreaterThanOrEqual(
      questions.y + questions.height,
    );
  });
});

test.describe("email capture, switched off", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${emailCaptureOffSite}/`);
  });

  test("shows nothing at all", async ({ page }) => {
    await expect(pickADate(page)).toBeVisible();
    await expect(emailCapture(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Email me new dates" })).toHaveCount(0);
    await expect(page.locator("form, input")).toHaveCount(0);
    await expect(
      page.getByText("Fixture line about leaving an email when no date works."),
    ).toHaveCount(0);
  });

  test('on desktop, "Pick a date" takes the width, rather than half of it beside an empty space', async ({
    page,
  }, testInfo) => {
    test.skip(onPhone(testInfo.project.name), "desktop layout");

    const { width } = page.viewportSize()!;
    expect((await box(pickADate(page))).width).toBeGreaterThan(width / 2);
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
      emailCapture(page).getByRole("heading", { level: 2 }),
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

  test('sits beside "Pick a date" on desktop, and below it on a phone', async ({
    page,
  }, testInfo) => {
    const dates = await box(pickADate(page));
    const capture = await box(emailCapture(page));

    if (onPhone(testInfo.project.name)) {
      expect(capture.y).toBeGreaterThanOrEqual(dates.y + dates.height);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    } else {
      expect(capture.x).toBeGreaterThanOrEqual(dates.x + dates.width);
      expect(capture.y).toBe(dates.y);
    }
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
