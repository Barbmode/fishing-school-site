import { defineConfig, devices } from "@playwright/test";

import { laterNow, laterPort, todayPort as port } from "./tests/e2e/servers";

const fixtureContent = "tests/fixtures/content";

/**
 * Browser tests run against the built site, built from the fixture content in
 * tests/fixtures/content, at a phone size and a desktop size. A second server
 * serves the same build as it will be on a later day (see tests/e2e/servers.ts).
 *
 * The site is built as Netlify builds a deploy preview, so credentials that
 * are not confirmed show, highlighted. The second server runs with CONTEXT
 * set to "production", to show that a page it builds again keeps the
 * build's answer. Unit tests in src/content/people.test.ts cover the live site.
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
  // Started in this order, each once the one before is ready: the second
  // serves a copy of the build the first makes.
  webServer: [
    {
      command: `next build && next start --port ${port}`,
      env: { CONTENT_DIR: fixtureContent, CONTEXT: "deploy-preview" },
      url: `http://localhost:${port}`,
      reuseExistingServer: false,
      timeout: 300_000,
    },
    {
      command: `node tests/e2e/serve-later.ts ${laterPort}`,
      env: {
        CONTENT_DIR: fixtureContent,
        FAKE_NOW: laterNow,
        CONTEXT: "production",
      },
      // Waits for the port, not a page, so no page is built before a test asks.
      port: laterPort,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
