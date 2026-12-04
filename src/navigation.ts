import type { ClassesView } from "@/content";

/** The About us page: the school's story and every instructor. */
export const aboutHref = "/about";

/** The levels page: how levels work, which the home page and the class pages link to. */
export const levelsHref = "/levels";

/** The questions page, which the home page and the class pages link to. */
export const questionsHref = "/questions";

/**
 * The site's pages, in menu order. The header menu and the footer both list
 * these. When a page is built, add it here; until then it stays out, so no
 * link on the site leads to "page not found". A subject's class page is not
 * listed: it is reached from the classes list.
 */
export const pages: readonly { href: string; label: string }[] = [
  { href: "/", label: "Home" },
  { href: "/classes", label: "Classes" },
  { href: levelsHref, label: "Levels" },
  { href: aboutHref, label: "About us" },
  { href: questionsHref, label: "Questions" },
];

/** Where one view of the classes list lives: `/classes` for everyone, `/classes/kids` for kids. */
export function classesViewHref(view: ClassesView) {
  return view === "everyone" ? "/classes" : `/classes/${view}`;
}

/** Where a subject's page lives, from its slug: `/classes/fishing`. */
export function subjectHref(slug: string) {
  return `/classes/${slug}`;
}
