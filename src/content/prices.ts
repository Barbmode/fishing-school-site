import type { ClassVersion, StartingPrice } from "./schemas.ts";

/**
 * The lowest starting price among a subject's class versions, for the sign-up
 * bar's "From $60". Versions with no starting price are left out, and with
 * none at all there is no lowest. While any price is still a placeholder the
 * lowest can't be known, so the first placeholder stands in for it.
 */
export function lowestStartingPrice(
  versions: readonly ClassVersion[],
): StartingPrice | undefined {
  const prices = versions.flatMap(({ startingPrice }) =>
    startingPrice ? [startingPrice] : [],
  );
  const placeholder = prices.find(({ dollars }) => dollars === null);
  if (placeholder) return placeholder;
  const cheapest = Math.min(...prices.map(({ dollars }) => dollars ?? Infinity));
  return prices.find(({ dollars }) => dollars === cheapest);
}
