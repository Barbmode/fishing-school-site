import {
  expect,
  test,
  type APIRequestContext,
  type Page,
  type TestInfo,
} from "@playwright/test";

import {
  emailCaptureOffSite,
  laterSite,
  signupDestination,
  type ReceivedSignup,
} from "./servers";

// The handler the "Email me new dates" form sends to, over HTTP. It sends
// each address on to EMAIL_SIGNUP_URL, which is the stub destination in
// tests/e2e/stub-signup-destination.ts on the site as it is today and the
// site with email capture switched off. The site on a later day has none.

const handler = "/api/email-signup";

/**
 * An email address no other test uses, so each test can find its own in
 * what the stub destination received. One starting "refused" is refused.
 */
function uniqueEmail(testInfo: TestInfo, start = "visitor") {
  return `${start}-${testInfo.project.name}-${testInfo.testId}-${Date.now()}@example.com`;
}

/** What the stub destination received for this email address. */
async function receivedFor(request: APIRequestContext, email: string) {
  const response = await request.get(`${signupDestination}/received`);
  const received = (await response.json()) as ReceivedSignup[];
  return received.filter(({ body }) => JSON.stringify(body).includes(email));
}

test.describe("the email sign-up handler", () => {
  test("sends an email address on to the destination, as JSON, and says it worked", async ({
    request,
  }, testInfo) => {
    const email = uniqueEmail(testInfo);

    const response = await request.post(handler, { data: { email } });

    expect(response.status()).toBe(200);
    expect(await receivedFor(request, email)).toEqual([
      { contentType: "application/json", body: { email } },
    ]);
  });

  test("trims spaces from around the address", async ({ request }, testInfo) => {
    const email = uniqueEmail(testInfo);

    const response = await request.post(handler, {
      data: { email: `  ${email} ` },
    });

    expect(response.status()).toBe(200);
    expect(await receivedFor(request, email)).toEqual([
      { contentType: "application/json", body: { email } },
    ]);
  });

  for (const [what, data] of [
    ["something that isn't an email address", { email: "not an email" }],
    ["an address with no dot in its domain", { email: "someone@localhost" }],
    ["no email address", {}],
    ["an address too long to be real", { email: `${"a".repeat(250)}@example.com` }],
    ["more than an email address", { email: "x@example.com", phone: "8135550100" }],
  ] as const) {
    test(`refuses ${what}, and sends nothing on`, async ({ request }) => {
      const response = await request.post(handler, { data });

      expect(response.status()).toBe(400);
      expect(await receivedFor(request, JSON.stringify(data))).toEqual([]);
    });
  }

  test("refuses a body that isn't JSON", async ({ request }) => {
    const response = await request.post(handler, {
      headers: { "content-type": "text/plain" },
      data: "email=someone@example.com",
    });

    expect(response.status()).toBe(400);
  });

  test("says it failed when the destination refuses the address", async ({
    request,
  }, testInfo) => {
    const email = uniqueEmail(testInfo, "refused");

    const response = await request.post(handler, { data: { email } });

    expect(response.status()).toBe(502);
    expect(await receivedFor(request, email)).toHaveLength(1);
  });

  test("says it failed when there is nowhere to send the address", async ({
    request,
  }, testInfo) => {
    const response = await request.post(`${laterSite}${handler}`, {
      data: { email: uniqueEmail(testInfo) },
    });

    expect(response.status()).toBe(503);
  });

  test("takes no address while email capture is switched off", async ({
    request,
  }, testInfo) => {
    const email = uniqueEmail(testInfo);

    const response = await request.post(`${emailCaptureOffSite}${handler}`, {
      data: { email },
    });

    expect(response.status()).toBe(404);
    expect(await receivedFor(request, email)).toEqual([]);
  });
});

test.describe("a visitor leaving their email, with nothing stubbed", () => {
  /** The form, in the box that closes the home page. */
  function emailCapture(page: Page) {
    return page.getByRole("group", { name: "Fixture hear about new dates" });
  }

  async function leaveEmail(page: Page, email: string) {
    await page.goto("/");
    await emailCapture(page).getByLabel("Fixture email address").fill(email);
    await emailCapture(page)
      .getByRole("button", { name: "Email me new dates" })
      .click();
  }

  test("reaches the destination, and the visitor sees the confirmation", async ({
    page,
    request,
  }, testInfo) => {
    const email = uniqueEmail(testInfo);

    await leaveEmail(page, email);

    await expect(emailCapture(page).getByRole("status")).toHaveText(
      "Fixture thanks, we'll email you about new dates.",
    );
    expect(await receivedFor(request, email)).toEqual([
      { contentType: "application/json", body: { email } },
    ]);
  });

  test("refused by the destination, the visitor sees the failure message", async ({
    page,
  }, testInfo) => {
    await leaveEmail(page, uniqueEmail(testInfo, "refused"));

    await expect(emailCapture(page).getByRole("alert")).toHaveText(
      "Fixture sorry, that didn't work. Please try again.",
    );
  });
});
