import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Netlify's build variables, written into the site by the build: which
  // deploy it is for, and its address (see src/deploy.ts). So a page the live
  // server builds again on its own says the same, whatever the server's own
  // environment has in it.
  env: {
    CONTEXT: process.env.CONTEXT ?? "",
    URL: process.env.URL ?? "",
    DEPLOY_PRIME_URL: process.env.DEPLOY_PRIME_URL ?? "",
  },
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
