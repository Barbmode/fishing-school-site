import { cacheLife } from "next/cache";

import { ContentText } from "@/components/content-text";
import { content, startOfNextSchoolDay } from "@/content";

/**
 * The notice at the top of every page, while one is showing.
 *
 * Pages are built ahead of time, and the site is only rebuilt when content
 * changes. So each page is rebuilt on its own when the next day starts on
 * Tampa Bay, the only time a notice can end, and an ended notice is gone from
 * then on without a new deploy.
 */
export async function SiteNotice() {
  "use cache";
  // The time the page is built or rebuilt.
  const now = new Date();
  const untilNextDay = Math.ceil(
    (startOfNextSchoolDay(now).getTime() - now.getTime()) / 1000,
  );
  // Build the page again from the next midnight. A visit within five minutes
  // of it may still get the old page while the new one is built; after that,
  // a visit waits for the new page. (Next.js needs the five minutes, and at
  // least a minute's wait, to keep the page static.)
  const revalidate = Math.max(untilNextDay, 60);
  cacheLife({ stale: 300, revalidate, expire: revalidate + 300 });

  const notice = content.notice(now);
  if (!notice) return null;

  return (
    <section aria-label="Notice" className="bg-ink text-ground">
      <div className="mx-auto max-w-page px-gutter py-stack">
        <p className="max-w-measure font-bold">
          <ContentText value={notice.text} />
        </p>
      </div>
    </section>
  );
}
