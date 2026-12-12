import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// These tests run against the fixture content in tests/fixtures/content:
// contact.yaml has the page's words, and site.yaml the phone number,
// (813) 555-0100, and the email address, hello@example.com.

const onPhone = (projectName: string) => projectName === "phone";

function main(page: Page) {
  return page.getByRole("main");
}

test.beforeEach(async ({ page }) => {
  await page.goto("/contact");
});

test("shows its title and intro from content", async ({ page }) => {
  await expect(page).toHaveTitle("Fixture contact us | Fixture Fishing School");
  await expect(main(page).getByRole("heading", { level: 1 })).toHaveText(
    "Fixture contact us",
  );
  await expect(
    main(page).getByText("Fixture line about getting in touch."),
  ).toBeVisible();
});

test("shows the phone number from site settings, with links to call and to text it", async ({
  page,
}) => {
  const phone = main(page).getByRole("region", { name: "Fixture text or call" });
  await expect(phone).toContainText("(813) 555-0100");
  await expect(
    phone.getByRole("link", { name: "Call (813) 555-0100" }),
  ).toHaveAttribute("href", "tel:+18135550100");
  await expect(
    phone.getByRole("link", { name: "Text (813) 555-0100" }),
  ).toHaveAttribute("href", "sms:+18135550100");
});

test("shows the email address from site settings as a link that opens an email to it", async ({
  page,
}) => {
  const email = main(page).getByRole("region", { name: "Fixture email" });
  await expect(
    email.getByRole("link", { name: "hello@example.com" }),
  ).toHaveAttribute("href", "mailto:hello@example.com");
});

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

test("Contact is in the footer, and in the menu on a phone only", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  if (onPhone(testInfo.project.name)) {
    await page.getByRole("button", { name: "Menu" }).click();
  }

  const inMenu = page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Contact", exact: true });
  if (onPhone(testInfo.project.name)) {
    await expect(inMenu).toHaveAttribute("href", "/contact");
  } else {
    // The row across the top on desktop has room for five pages; Contact
    // isn't one of them.
    await expect(inMenu).toHaveCount(0);
  }
  await expect(
    page
      .getByRole("navigation", { name: "Footer" })
      .getByRole("link", { name: "Contact", exact: true }),
  ).toHaveAttribute("href", "/contact");
});
