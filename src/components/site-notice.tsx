import { cacheLife } from "next/cache";

import { ContentText } from "@/components/content-text";
import { untilNextSchoolDay } from "@/components/until-next-school-day";
import { content, noticeShowing, type Notice } from "@/content";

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
  cacheLife(untilNextSchoolDay(now));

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
