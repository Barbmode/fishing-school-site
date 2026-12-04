import type { MetadataRoute } from "next";

import { fullAddress, hiddenFromSearch } from "@/page-metadata";

/**
 * The robots file, /robots.txt. While the site is hidden from search, as it
 * is until `hideFromSearch` is switched off in the site settings and always
 * on a deploy preview, it asks every search engine not to crawl any page, as
 * each page asks not to be listed (see src/app/layout.tsx). Otherwise it lets
 * them crawl every page and points them to the sitemap.
 */
export default function robots(): MetadataRoute.Robots {
  return hiddenFromSearch()
    ? { rules: { userAgent: "*", disallow: "/" } }
    : {
        rules: { userAgent: "*", allow: "/" },
        sitemap: fullAddress("/sitemap.xml"),
      };
}
