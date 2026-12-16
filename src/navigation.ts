import type { ClassesView, PolicyId } from "@/content";

/** The About us page: the school's story and every instructor. */
export const aboutHref = "/about";

/** The questions page, which the home page and the class pages link to. */
export const questionsHref = "/questions";

/** The levels page: each level, and the classes that count toward it. */
export const levelsHref = "/levels";

/** The fishing reports page: every report, newest first. */
export const fishingReportsHref = "/fishing-reports";

/** The Where we meet page: each place classes meet, with directions and parking. */
export const whereWeMeetHref = "/where-we-meet";

/** The contact page: the phone number to call or text, and the email address. */
export const contactHref = "/contact";

/** The policies page: the waiver, privacy and photo consent. */
export const policiesHref = "/policies";

/** A page of the site, as the footer and the header menu link to it. */
type Page = {
  href: string;
  label: string;
  /**
   * Whether the header menu lists it too: `"always"` at every size, or
   * `"phone"` only in the list the Menu button opens on a phone, which has
   * room for more. Left out, the page is in the footer only.
   */
  menu?: "always" | "phone";
};

/**
 * The site's pages, in order. The footer lists every one; the header menu
 * only those with a `menu`, in the same order. When a page is built, add it
 * here; until then it stays out, so no link on the site leads to "page not
 * found". A subject's class page is not listed: it is reached from the
 * classes list.
 *
 * On desktop the school's mark and name, the `"always"` pages and "See all
 * dates" share one row from a laptop's width, which has room for five pages
 * beside a name as long as "Tampa Bay Fishing School"; at the narrowest
 * desktop width the pages take a row of their own under the name
 * (tests/e2e/site-shell.spec.ts checks both). Home is never in
 * the menu: the school name links home.
 */
export const pages: readonly Page[] = [
  { href: "/", label: "Home" },
  { href: "/classes", label: "Classes", menu: "always" },
  { href: levelsHref, label: "Levels", menu: "always" },
  { href: fishingReportsHref, label: "Fishing reports", menu: "always" },
  { href: aboutHref, label: "About us", menu: "always" },
  { href: whereWeMeetHref, label: "Where we meet" },
  { href: questionsHref, label: "Questions", menu: "always" },
  { href: contactHref, label: "Contact", menu: "phone" },
  { href: policiesHref, label: "Waiver and policies" },
];

/** The pages the header menu lists, in order. */
export const menuPages = pages.filter(({ menu }) => menu);

/** Where one view of the classes list lives: `/classes` for everyone, `/classes/kids` for kids. */
export function classesViewHref(view: ClassesView) {
  return view === "everyone" ? "/classes" : `/classes/${view}`;
}

/** Where a subject's page lives, from its slug: `/classes/fishing`. */
export function subjectHref(slug: string) {
  return `/classes/${slug}`;
}

/** Where a fishing report's page lives, from its slug: `/fishing-reports/redfish-on-the-flats`. */
export function fishingReportHref(slug: string) {
  return `${fishingReportsHref}/${slug}`;
}

/** Where one policy is on the policies page: `/policies#privacy`. */
export function policyHref(id: PolicyId) {
  return `${policiesHref}#${id}`;
}

/** Where one level is on the levels page: `/levels#level-2`. */
export function levelHref(number: number) {
  return `${levelsHref}#${levelId(number)}`;
}

/** The id of one level on the levels page, the part after `#` in its link. */
export function levelId(number: number) {
  return `level-${number}`;
}

/** Where one place is on the Where we meet page: `/where-we-meet#place-picnic-island`. */
export function placeHref(id: string) {
  return `${whereWeMeetHref}#${placeId(id)}`;
}

/**
 * The id of one place on the Where we meet page, the part after `#` in its
 * link. Prefixed, so a place's id can't clash with another on the page.
 */
export function placeId(id: string) {
  return `place-${id}`;
}

/**
 * A link that opens the visitor's maps app at an address: Google Maps' own
 * link for searching a place, which opens its app on a phone that has it,
 * and its website anywhere else.
 */
export function mapsHref(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}
