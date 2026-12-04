/**
 * Dates in content, such as a notice's "showUntil", are calendar days on
 * Tampa Bay, written like 2026-06-30. A day there starts and ends at local
 * midnight, whatever time zone the server runs in.
 */
const schoolTimeZone = "America/New_York";

const wallClock = new Intl.DateTimeFormat("en-US", {
  timeZone: schoolTimeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** The date and time on the school's clock at a moment, as numbers. */
function schoolClock(moment: Date) {
  const parts = Object.fromEntries(
    wallClock
      .formatToParts(moment)
      .filter(({ type }) => type !== "literal")
      .map(({ type, value }) => [type, Number(value)]),
  );
  return parts as Record<
    "year" | "month" | "day" | "hour" | "minute" | "second",
    number
  >;
}

/** How far the school's clock is ahead of UTC at a moment, in milliseconds (negative: behind). */
function offsetAt(moment: Date) {
  const { year, month, day, hour, minute, second } = schoolClock(moment);
  const asIfUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  return asIfUtc - Math.floor(moment.getTime() / 1000) * 1000;
}

/** The school's calendar date at a moment, written like 2026-06-30. */
export function schoolDate(moment: Date) {
  const { year, month, day } = schoolClock(moment);
  return [
    String(year).padStart(4, "0"),
    String(month).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

/**
 * The moment the school's next day starts: the coming midnight on Tampa Bay.
 * Anything that depends on the date, such as whether a notice shows, can
 * only change then.
 */
export function startOfNextSchoolDay(moment: Date) {
  const { year, month, day } = schoolClock(moment);
  const midnightAsIfUtc = Date.UTC(year, month - 1, day + 1);
  // The clock may change between now and midnight (daylight saving time), so
  // take the offset at midnight itself, found from a first guess.
  const guess = new Date(midnightAsIfUtc - offsetAt(moment));
  return new Date(midnightAsIfUtc - offsetAt(guess));
}

/** Whether text is a real calendar date written like 2026-06-30. */
export function isCalendarDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** A calendar date as a moment: midnight UTC that day, for counting days. */
function calendarDay(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

const dayLength = 24 * 60 * 60 * 1000;

/**
 * How many days old something dated on a calendar day is at a moment, on
 * Tampa Bay's calendar: 0 on the day itself, 1 the day after. Negative for a
 * day still to come.
 */
export function daysOld(date: string, moment: Date) {
  return Math.round(
    (calendarDay(schoolDate(moment)) - calendarDay(date)) / dayLength,
  );
}

const longDateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

/** A calendar date as people read it, like "June 30, 2026". */
export function longDate(date: string) {
  return longDateFormat.format(new Date(calendarDay(date)));
}
