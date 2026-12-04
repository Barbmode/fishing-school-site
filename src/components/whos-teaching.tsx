import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { PhotoSlot } from "@/components/photo-slot";
import { content } from "@/content";
import { aboutHref } from "@/navigation";

/**
 * The home page's "Who's teaching": a photo, a few sentences about who runs
 * the school and a link to About us.
 * On desktop the photo sits beside the words. It shares its row with the
 * fishing report, and takes the whole row when the fishing report is left out.
 */
export function WhosTeaching() {
  const { heading, text, photo, aboutLink } = content.homePage().whosTeaching;

  return (
    <section aria-labelledby="whos-teaching" className="desktop:only:col-span-2">
      <h2 id="whos-teaching" className="mb-stack text-heading font-bold">
        <ContentText value={heading} />
      </h2>
      <div className="grid gap-stack desktop:grid-cols-2 desktop:items-start desktop:gap-section">
        <PhotoSlot
          photo={photo}
          // At most half the page width on desktop, full width on a phone.
          // Keep in step with --breakpoint-desktop and --container-page in
          // globals.css.
          sizes="(min-width: 60rem) 36rem, 100vw"
        />
        <div className="flex max-w-measure flex-col items-start gap-stack">
          <p className="text-lead">
            <ContentText value={text} />
          </p>
          <Link href={aboutHref} className={textLink}>
            <ContentText value={aboutLink} />
          </Link>
        </div>
      </div>
    </section>
  );
}
