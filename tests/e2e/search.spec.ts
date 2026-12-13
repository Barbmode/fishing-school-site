import {
  expect,
  test,
  type APIRequestContext,
  type Locator,
  type Page,
} from "@playwright/test";

import { freshReport } from "./fresh-report";
import { committedReportRoutes, everyRoute, unknownRoute } from "./routes";
import { shownToSearchSite, siteAddress } from "./servers";

// These tests run against the fixture content in tests/fixtures/content,
// which hides the site from search engines, and against a build of it shown
// to search engines (see tests/e2e/serve-switches-flipped.ts). Both builds
// are given siteAddress as the site's own address.

const school = "Fixture Fishing School";
const schoolDescription =
  "Fixture description of the school for link previews.";

/** Each page's own title, which the school's name follows, and its description. */
const expected: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Learn to run a boat and fish Tampa Bay",
    description: schoolDescription,
  },
  "/classes": { title: "Fixture all classes", description: schoolDescription },
  "/classes/adults": {
    title: "Fixture classes for adults",
    description: "Fixture line for the adults' door.",
  },
  "/classes/families": {
    title: "Fixture classes for families",
    description: "Fixture line for the families' door.",
  },
  "/classes/kids": {
    title: "Fixture classes for kids",
    description: "Fixture line for the kids' door.",
  },
  "/classes/fishing": {
    title: "Fishing",
    description: "Fixture line about fishing.",
  },
  "/classes/running-a-boat": {
    title: "Running a boat",
    description: "Fixture line about running a boat.",
  },
  "/classes/conservation": {
    title: "Conservation",
    description: "Fixture line about conservation.",
  },
  "/classes/gear": { title: "Gear", description: "Fixture line about gear." },
  "/about": {
    title: "Fixture about us",
    description: "Fixture first paragraph of the school's story.",
  },
  "/questions": { title: "Fixture questions", description: schoolDescription },
  "/levels": {
    title: "Fixture levels",
    description: "Fixture line about how the levels work.",
  },
  "/where-we-meet": {
    title: "Fixture where we meet",
    description: "Fixture line about where classes meet.",
  },
  "/fishing-reports": {
    title: "Fixture fishing reports",
    description: "Fixture line about the fishing reports.",
  },
  "/fishing-reports/fixture-old-report": {
    title: "Fixture old report",
    description:
      "Fixture first lines of the old report, with [FISH] in them. Fixture next line of the same paragraph.",
  },
  "/fishing-reports/fixture-older-report": {
    title: "Fixture older report",
    description: "Fixture first lines of the older report.",
  },
  "/fishing-reports/fixture-oldest-report": {
    title: "Fixture oldest report",
    description: "Fixture first lines of the oldest report.",
  },
  [`/fishing-reports/${freshReport.slug}`]: {
    title: freshReport.headline,
    description: freshReport.firstLines,
  },
  "/contact": {
    title: "Fixture contact us",
    description: "Fixture line about getting in touch.",
  },
  "/policies": {
    title: "Fixture waiver and policies",
    description: "Fixture line about the policies.",
  },
};

/** A page's address in full, as search engines and link previews are given it. */
function inFull(route: string) {
  return new URL(route, siteAddress).href;
}

/**
 * The address in an attribute, written as `inFull` writes it, so the same
 * address spelt another way, such as the home page without its last "/",
 * still matches.
 */
async function addressIn(locator: Locator, attribute: string) {
  const address = await locator.getAttribute(attribute);
  return address === null ? null : new URL(address).href;
}

function meta(page: Page, attribute: "name" | "property", value: string) {
  return page.locator(`meta[${attribute}="${value}"]`);
}

test("every page has its title and description here", () => {
  expect(Object.keys(expected).toSorted()).toEqual(everyRoute.toSorted());
});

test.describe("each page's title, description and link preview", () => {
  for (const route of everyRoute) {
    test(`on ${route}, come from its content, with its address in full`, async ({
      page,
    }) => {
      const { title, description } = expected[route];
      const fullTitle = `${title} | ${school}`;
      await page.goto(route);

      await expect(page).toHaveTitle(fullTitle);
      await expect(meta(page, "name", "description")).toHaveAttribute(
        "content",
        description,
      );
      expect(
        await addressIn(page.locator('link[rel="canonical"]'), "href"),
      ).toBe(inFull(route));

      await expect(meta(page, "property", "og:title")).toHaveAttribute(
        "content",
        fullTitle,
      );
      await expect(meta(page, "property", "og:description")).toHaveAttribute(
        "content",
        description,
      );
      expect(await addressIn(meta(page, "property", "og:url"), "content")).toBe(
        inFull(route),
      );
      await expect(meta(page, "property", "og:site_name")).toHaveAttribute(
        "content",
        school,
      );
      await expect(meta(page, "property", "og:type")).toHaveAttribute(
        "content",
        "website",
      );
      await expect(meta(page, "name", "twitter:card")).toHaveAttribute(
        "content",
        "summary",
      );
    });
  }

  test("the not-found page has its title, and no address of its own", async ({
    page,
  }) => {
    await page.goto(unknownRoute);

    await expect(page).toHaveTitle(`Fixture page not found | ${school}`);
    await expect(meta(page, "name", "description")).toHaveAttribute(
      "content",
      schoolDescription,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    await expect(meta(page, "property", "og:url")).toHaveCount(0);
  });
});

/** The addresses the sitemap lists, in its order. */
async function sitemapAddresses(request: APIRequestContext, site = "") {
  const response = await request.get(`${site}/sitemap.xml`);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/xml/);
  const xml = await response.text();
  return [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(
    ([, address]) => address,
  );
}

/** The lines of the robots file, each without spaces around it. */
async function robotsLines(request: APIRequestContext, site = "") {
  const response = await request.get(`${site}/robots.txt`);
  expect(response.status()).toBe(200);
  return (await response.text()).split("\n").map((line) => line.trim());
}

test.describe("the sitemap", () => {
  test("lists every page once, by its address in full, and no other", async ({
    request,
  }) => {
    const listed = await sitemapAddresses(request);

    expect(listed.toSorted()).toEqual(everyRoute.map(inFull).toSorted());
  });
});

test.describe("while the site settings hide the site from search", () => {
  for (const route of everyRoute) {
    test(`${route} asks search engines not to list it`, async ({ page }) => {
      await page.goto(route);

      await expect(meta(page, "name", "robots")).toHaveAttribute(
        "content",
        "noindex, nofollow",
      );
    });
  }

  test("the robots file asks every search engine not to crawl any page", async ({
    request,
  }) => {
    const lines = await robotsLines(request);

    expect(lines).toContain("User-Agent: *");
    expect(lines).toContain("Disallow: /");
    expect(lines.filter((line) => line.startsWith("Allow:"))).toEqual([]);
  });
});

test.describe("once the site settings show the site to search engines", () => {
  // That build has one fishing report, the fresh one, and none of the
  // reports dated long ago; see serve-switches-flipped.ts.
  const committed = committedReportRoutes();
  const routes = everyRoute.filter((route) => !committed.includes(route));

  for (const route of routes) {
    test(`${route} may be listed`, async ({ page }) => {
      await page.goto(`${shownToSearchSite}${route}`);

      await expect(page).toHaveTitle(`${expected[route].title} | ${school}`);
      await expect(meta(page, "name", "robots")).toHaveCount(0);
    });
  }

  test("the robots file lets every search engine crawl every page, and names the sitemap", async ({
    request,
  }) => {
    const lines = await robotsLines(request, shownToSearchSite);

    expect(lines).toContain("User-Agent: *");
    expect(lines).toContain("Allow: /");
    expect(lines.filter((line) => line.startsWith("Disallow:"))).toEqual([]);
    expect(lines).toContain(`Sitemap: ${inFull("/sitemap.xml")}`);
  });

  test("the sitemap lists every page the same way", async ({ request }) => {
    const listed = await sitemapAddresses(request, shownToSearchSite);

    expect(listed.toSorted()).toEqual(routes.map(inFull).toSorted());
  });
});
