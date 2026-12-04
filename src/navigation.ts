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

/** Where the "Email me new dates" form sends an email address. */
export const emailSignupHref = "/api/email-signup";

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
  { href: fishingReportsHref, label: "Fishing reports" },
  { href: aboutHref, label: "About us" },
  { href: whereWeMeetHref, label: "Where we meet" },
  { href: questionsHref, label: "Questions" },
  { href: contactHref, label: "Contact" },
  { href: policiesHref, label: "Waiver and policies" },
];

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
