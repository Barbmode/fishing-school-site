/**
 * Email sign-up, shared by the "Email me new dates" form and the handler it
 * sends to, so the two agree on where an address goes and what counts as one.
 */

/** Where the "Email me new dates" form sends an email address. */
export const emailSignupHref = "/api/email-signup";

/** The longest email address email allows, in characters. */
export const longestEmailAddress = 254;

/**
 * What an email address looks like here: something, an "@", then a domain
 * with a dot in it, and no spaces. Browsers take `someone@localhost` as an
 * address, so the form's field carries this too, as its `pattern`, which
 * must match the whole value.
 */
export const emailAddressPattern = String.raw`[^\s@]+@[^\s@]+\.[^\s@]+`;

const emailAddress = new RegExp(`^(?:${emailAddressPattern})$`, "u");

/** Whether a value, without spaces around it, is an email address. */
export function isEmailAddress(value: string) {
  return value.length <= longestEmailAddress && emailAddress.test(value);
}
