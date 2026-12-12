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

/**
 * The site with its site settings the other way round: a build of a copy of
 * the fixture content with email capture switched off, the site shown to
 * search engines, the school's line left out, the home page's top photo and
 * door photos filled in and proof lines added, and only those changed (see
 * serve-switches-flipped.ts). The fixture content switches email capture on,
 * hides the site, gives the school a line, leaves those photos to come and
 * has no proof lines.
 */
export const switchesFlippedPort = 3102;
const switchesFlippedSite = `http://localhost:${switchesFlippedPort}`;

/** The site with email capture switched off: its switches flipped. */
export const emailCaptureOffSite = switchesFlippedSite;

/** The site shown to search engines: the site with its switches flipped. */
export const shownToSearchSite = switchesFlippedSite;

/** The site with no school's line: the site with its switches flipped. */
export const noSchoolLineSite = switchesFlippedSite;

/**
 * The site with the home page's top photo and door photos filled in: the
 * site with its switches flipped.
 */
export const withHomePhotosSite = switchesFlippedSite;

/**
 * The site with proof lines (see proof-lines.ts): the site with its switches
 * flipped. The fixture content has none.
 */
export const withProofLinesSite = switchesFlippedSite;

/**
 * The site's own address, which every build of the fixture site is given in
 * URL, as Netlify gives the live site's build (see playwright.config.ts).
 * Pages name themselves by it in their canonical links and link previews,
 * and the sitemap lists them by it.
 */
export const siteAddress = "https://fixture-school.example.com";

/**
 * Where the site sends email sign-ups in the tests, as EMAIL_SIGNUP_URL: a
 * stub that keeps what it is sent (see stub-signup-destination.ts). The
 * site as it is today and the site with email capture switched off are
 * given it. The site on a later day isn't, so it has nowhere to send them.
 */
export const signupDestinationPort = 3103;
export const signupDestination = `http://localhost:${signupDestinationPort}`;

/** What the stub destination was sent, as GET /received lists it. */
export type ReceivedSignup = { contentType: string; body: unknown };
