import { defineConfig, devices } from "@playwright/test";

const port = 3100;

/**
 * Browser tests run against the built site, built from the fixture content in
 * tests/fixtures/content, at a phone size and a desktop size.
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
  webServer: {
    command: `next build && next start --port ${port}`,
    env: { CONTENT_DIR: "tests/fixtures/content" },
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
