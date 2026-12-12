import { defineConfig, devices } from "@playwright/test";

import {
  laterNow,
  laterPort,
  signupDestination,
  signupDestinationPort,
  siteAddress,
  switchesFlippedPort,
  todayPort as port,
} from "./tests/e2e/servers";

const fixtureContent = "tests/fixtures/content";

/**
 * Netlify's build variables for the live site (see src/deploy.ts), so the
 * builds name their pages by siteAddress and follow the search switch.
 * A deploy preview's are tested in src/deploy.test.ts.
 */
const asTheLiveSite = { CONTEXT: "production", URL: siteAddress };

/**
 * Browser tests run against the built site, built from the fixture content in
 * tests/fixtures/content, at a phone size and a desktop size. A second server
 * serves the same build as it will be on a later day, and a third a build
 * with the site's two switches flipped, email capture off and shown to
 * search engines, and the school's line left out (see tests/e2e/servers.ts).
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "off",
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
  // Started in this order, each once the one before is ready. The site with
  // its switches flipped is built before the main build, in the same .next
  // folder, and serves a copy of it. The later day serves a copy of
  // the main build.
  webServer: [
    {
      command: `node tests/e2e/stub-signup-destination.ts ${signupDestinationPort}`,
      port: signupDestinationPort,
      reuseExistingServer: false,
      timeout: 10_000,
    },
    {
      command: `node tests/e2e/serve-switches-flipped.ts ${switchesFlippedPort}`,
      env: {
        CONTENT_DIR: fixtureContent,
        EMAIL_SIGNUP_URL: signupDestination,
        ...asTheLiveSite,
      },
      // Waits for the port, not a page, so no page is built before a test asks.
      port: switchesFlippedPort,
      reuseExistingServer: false,
      timeout: 300_000,
      // Lets it remove its copy of the build.
      gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
    },
    {
      // First the fixture fishing report dated today (see
      // tests/e2e/fresh-report.ts), so the build has it.
      command: `node tests/e2e/write-fresh-report.ts && next build && next start --port ${port}`,
      env: {
        CONTENT_DIR: fixtureContent,
        EMAIL_SIGNUP_URL: signupDestination,
        ...asTheLiveSite,
      },
      url: `http://localhost:${port}`,
      reuseExistingServer: false,
      timeout: 300_000,
    },
    {
      command: `node tests/e2e/serve-later.ts ${laterPort}`,
      env: { CONTENT_DIR: fixtureContent, FAKE_NOW: laterNow },
      // Waits for the port, not a page, so no page is built before a test asks.
      port: laterPort,
      reuseExistingServer: false,
      timeout: 60_000,
      // Lets it remove its copy of the build. Otherwise Playwright kills it
      // outright, with no chance to.
      gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
    },
  ],
});
