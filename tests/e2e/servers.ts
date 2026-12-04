// The servers the browser tests run against. Both serve the same build of the
// fixture content in tests/fixtures/content.

// Playwright loads this file with its config before it starts the servers,
// and so before the build. The test workers load it again later, but they
// inherit the environment, so they all see the first moment.
process.env.E2E_BEFORE_BUILD ??= new Date().toISOString();

/** A moment before the browser tests' build began. */
export const beforeBuild = new Date(process.env.E2E_BEFORE_BUILD);

/** The site as it is today. */
export const todayPort = 3100;

/**
 * The site on a later day, with no new build: a copy of the same build whose
 * server's clock reads `laterNow`. Pages built today are out of date by then,
 * so the server must build them again on its own.
 */
export const laterPort = 3101;

/** Six minutes past midnight on 1 January 3000, Tampa Bay time: just after the fixture notice's last day. */
export const laterNow = "3000-01-01T00:06:00-05:00";

export const laterSite = `http://localhost:${laterPort}`;
