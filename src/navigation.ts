/**
 * The site's pages, in menu order. The header menu and the footer both list
 * these. When a page is built, add it here; until then it stays out, so no
 * link on the site leads to "page not found".
 */
export const pages: readonly { href: string; label: string }[] = [
  { href: "/", label: "Home" },
];
