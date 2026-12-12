import type { MetadataRoute } from "next";

import { classesViews, content } from "@/content";
import {
  classesViewHref,
  fishingReportHref,
  pages,
  subjectHref,
} from "@/navigation";
import { fullAddress } from "@/page-metadata";

/**
 * The sitemap, /sitemap.xml: every page, by its address in full. That is the
 * pages in the footer (every one in src/navigation.ts, in the menu or not),
 * each view of the classes list, each subject's class page and each fishing
 * report. A page that is in none of those must be added here when it is
 * built.
 *
 * It is there while the site is hidden from search too; only the robots file
 * points search engines to it, once the site is shown to them.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const hrefs = new Set([
    ...pages.map(({ href }) => href),
    ...classesViews.map(classesViewHref),
    ...content.subjects().map(({ slug }) => subjectHref(slug)),
    ...content.fishingReports().map(({ slug }) => fishingReportHref(slug)),
  ]);
  return [...hrefs].map((href) => ({ url: fullAddress(href) }));
}
