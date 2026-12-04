import type { MetadataRoute } from "next";

import { content } from "@/content";
import { fullAddress } from "@/page-metadata";

/**
 * The robots file, /robots.txt. While `hideFromSearch` is on in the site
 * settings, it asks every search engine not to crawl any page, as each page
 * asks not to be listed (see src/app/layout.tsx). Once it is off, it lets
 * them crawl every page and points them to the sitemap.
 */
export default function robots(): MetadataRoute.Robots {
  return content.siteSettings().hideFromSearch
    ? { rules: { userAgent: "*", disallow: "/" } }
    : {
        rules: { userAgent: "*", allow: "/" },
        sitemap: fullAddress("/sitemap.xml"),
      };
}
