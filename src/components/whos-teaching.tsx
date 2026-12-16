import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { PhotoSlot } from "@/components/photo-slot";
import { ProofLines } from "@/components/proof-lines";
import { content } from "@/content";
import { aboutHref } from "@/navigation";

/**
 * The home page's "Who's teaching", the second section, straight after the
 * top: a photo, a few sentences about who runs the school, the proof lines
 * and a link to About us. It has the page width to itself. On desktop the
 * photo is on one side and the words on the other; on a phone they stack.
 */
export function WhosTeaching() {
  const { heading, text, photo, aboutLink } = content.homePage().whosTeaching;

  return (
    <section
      aria-labelledby="whos-teaching"
      className="mx-auto max-w-page px-gutter pb-section desktop:pb-section-wide"
    >
      <h2 id="whos-teaching" className="mb-stack text-heading font-heavy">
        <ContentText value={heading} />
      </h2>
      <div className="grid gap-stack desktop:grid-cols-2 desktop:items-start desktop:gap-section">
        <PhotoSlot
          photo={photo}
          // Half the page width less the gap between the halves on desktop,
          // the page width on a phone, each less a gutter each side. Keep in
          // step with --breakpoint-desktop, --container-page, --spacing-gutter
          // and --spacing-section in globals.css.
          sizes="(min-width: 72rem) 33.25rem, (min-width: 60rem) calc(50vw - 2.75rem), calc(100vw - 2.5rem)"
        />
        <div className="flex max-w-measure flex-col items-start gap-stack">
          <p className="text-lead">
            <ContentText value={text} />
          </p>
          <ProofLines />
          <Link href={aboutHref} className={textLink}>
            <ContentText value={aboutLink} />
          </Link>
        </div>
      </div>
    </section>
  );
}
