import type { Metadata } from "next";

import { content } from "@/content";
import { thisDeploy } from "@/deploy";

/**
 * A page's address in full, like https://example.com/classes/fishing, from
 * its address on the site, like /classes/fishing, for search engines and
 * link previews, which need it in full. It starts with the address of the
 * deploy: the site's main address on the live site, a preview's own on a
 * preview (see src/deploy.ts).
 */
export function fullAddress(href: string) {
  return new URL(href, thisDeploy.address).href;
}

/**
 * Whether search engines are kept away from the site: while `hideFromSearch`
 * is on in the site settings, until launch, and always on a deploy preview,
 * so a preview is never listed in place of the live site.
 */
export function hiddenFromSearch() {
  return content.siteSettings().hideFromSearch || thisDeploy.isPreview;
}

/**
 * A page's title, description and link preview, for its `generateMetadata`.
 * The title is the page's own, then the school's name. The description is
 * the page's own, or the school's from the site settings when it has none.
 * A page with an address of its own names it in full, in its link preview
 * and as the one address search engines should list it under. Whether they
 * may list it at all is up to the layout (`hiddenFromSearch`).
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
