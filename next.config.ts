import type { NextConfig } from "next";

/**
 * The site's own address, like https://example.com, which pages name
 * themselves by in canonical links and link previews, and the sitemap lists
 * them by. Netlify sets URL during each build: the site's main address, its
 * own domain once one is added in Netlify and its netlify.app address until
 * then. Deploy previews get the main address too, so a preview's pages point
 * search engines at the live site's. With no URL, such as under `next dev`,
 * it is the address `next dev` serves.
 */
const siteAddress = new URL(process.env.URL || "http://localhost:3000").origin;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Written into the site by the build, so a page the live server builds
  // again on its own (see src/components/until-next-school-day.ts) names the
  // same address, whatever the server's own environment has in it.
  env: { SITE_ADDRESS: siteAddress },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
