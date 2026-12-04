import { startOfNextSchoolDay } from "@/content";

/**
 * How long a "use cache" component that depends on the date keeps what it
 * made, for its `cacheLife`: until the next day starts on Tampa Bay, the only
 * time the date can change what it shows. `now` is when the page is built or
 * built again. Pages are built ahead of time and the site is only rebuilt
 * when content changes, so this is what makes such a page change on its own,
 * with no new deploy.
 */
export function untilNextSchoolDay(now: Date) {
  const untilNextDay = Math.ceil(
    (startOfNextSchoolDay(now).getTime() - now.getTime()) / 1000,
  );
  // Build the page again from the next midnight. A visit within five minutes
  // of it may still get the old page while the new one is built; after that,
  // a visit waits for the new page. (Next.js needs the five minutes, and at
  // least a minute's wait, to keep the page static.)
  //
  // The CDN keeps its copy for the same time, counted from when the page was
  // built: Netlify's Next.js runtime dates each response by then, not by the
  // visit, so a copy the CDN stores late in the day still ends at midnight.
  const revalidate = Math.max(untilNextDay, 60);
  return { stale: 300, revalidate, expire: revalidate + 300 };
}
