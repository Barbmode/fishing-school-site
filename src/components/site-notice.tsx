import { cacheLife } from "next/cache";

import { ContentText } from "@/components/content-text";
import {
  content,
  noticeShowing,
  startOfNextSchoolDay,
  type Notice,
} from "@/content";

/** The notice at the top of every page, while one is showing. */
export function SiteNotice() {
  // Read outside the cache, so the notice as posted is part of the cache's
  // key. Otherwise `next dev` would keep showing the notice as it was before
  // an edit to the file, until the next midnight.
  return <NoticeToday posted={content.postedNotice()} />;
}

/**
 * The posted notice, if it is showing today on Tampa Bay.
 *
 * Pages are built ahead of time, and the site is only rebuilt when content
 * changes. So each page is rebuilt on its own when the next day starts on
 * Tampa Bay, the only time a notice can end, and an ended notice is gone from
 * then on without a new deploy.
 */
async function NoticeToday({ posted }: { posted: Notice | null }) {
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
  //
  // The CDN keeps its copy for the same time, counted from when the page was
  // built: Netlify's Next.js runtime dates each response by then, not by the
  // visit, so a copy the CDN stores late in the day still ends at midnight.
  const revalidate = Math.max(untilNextDay, 60);
  cacheLife({ stale: 300, revalidate, expire: revalidate + 300 });

  const notice = noticeShowing(posted, now);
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
