import type { Metadata } from "next";

import { content } from "@/content";

/**
 * A page's address in full, like https://example.com/classes/fishing, from
 * its address on the site, like /classes/fishing, for search engines and
 * link previews, which need it in full. The site's own address is set by
 * next.config.ts.
 */
export function fullAddress(href: string) {
  return new URL(href, process.env.SITE_ADDRESS).href;
}

/**
 * A page's title, description and link preview, for its `generateMetadata`.
 * The title is the page's own, then the school's name. The description is
 * the page's own, or the school's from the site settings when it has none.
 * A page with an address of its own names it in full, in its link preview
 * and as the one address search engines should list it under. Whether they
 * may list it at all is up to the layout (`hideFromSearch`).
 */
export function pageMetadata({
  title,
  description,
  href,
}: {
  /** The page's own title, such as "Fishing". */
  title: string;
  /** What the page is about, in a sentence or two. */
  description?: string;
  /** The page's address on the site, such as "/classes/fishing". The not-found page has none. */
  href?: string;
}): Metadata {
  const settings = content.siteSettings();
  const fullTitle = `${title} | ${settings.schoolName}`;
  const fullDescription = description ?? settings.description;
  const address = href === undefined ? undefined : fullAddress(href);
  return {
    title: { absolute: fullTitle },
    description: fullDescription,
    alternates: address ? { canonical: address } : undefined,
    openGraph: {
      type: "website",
      siteName: settings.schoolName,
      locale: "en_US",
      title: fullTitle,
      description: fullDescription,
      url: address,
    },
  };
}
