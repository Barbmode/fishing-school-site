import { schoolDate } from "./dates.ts";
import type { Notice } from "./schemas.ts";

/**
 * The posted notice if it is showing at a moment: from when it is posted to
 * the end of its "showUntil" day on Tampa Bay. Otherwise null.
 */
export function noticeShowing(
  posted: Notice | null,
  moment: Date,
): Notice | null {
  return posted && schoolDate(moment) <= posted.showUntil ? posted : null;
}
