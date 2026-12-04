import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    // Netlify says which kind of build this is in CONTEXT ("production",
    // "deploy-preview" or "branch-deploy"), and previews show credentials
    // that are not confirmed yet. CONTEXT is set while the site is built,
    // but the live server also builds pages again on its own (see
    // src/components/site-notice.tsx), where it may not be. So the build
    // writes its value into the site as BUILD_CONTEXT: wherever the code
    // reads process.env.BUILD_CONTEXT, the build puts this text in its place.
    // See src/content/previews.ts.
    BUILD_CONTEXT: process.env.CONTEXT ?? "",
  },
  cacheComponents: true,
  partialPrefetching: true,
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
