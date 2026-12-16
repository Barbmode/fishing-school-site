import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { PhotoSlot } from "@/components/photo-slot";
import { ProofLines } from "@/components/proof-lines";
import { content } from "@/content";
import { aboutHref } from "@/navigation";

/**
 * The home page's "Who's teaching", straight after the doors: one slim row
 * that answers a parent's first question. The instructor's face in a small
 * circle, and beside it a heading, a sentence or two about who teaches, the
 * proof lines and a link to About us. The same on a phone, smaller.
 */
export function WhosTeaching() {
  const { heading, text, photo, aboutLink } = content.homePage().whosTeaching;

  return (
    <section
      aria-labelledby="whos-teaching"
      className="mx-auto max-w-page px-gutter pb-section desktop:pb-section-wide"
    >
      <div className="flex items-start gap-gutter border-y border-rule py-gutter desktop:items-center desktop:gap-section desktop:py-section">
        {/* A circle crop of the photo. Keep in step with --spacing-face in globals.css. */}
        <div className="size-face shrink-0 overflow-hidden rounded-round desktop:size-face-wide *:size-full">
          <PhotoSlot
            photo={photo}
            sizes="(min-width: 60rem) 8rem, 5rem"
            small
          />
        </div>
        <div className="flex max-w-measure min-w-flush flex-col items-start gap-snug">
          <h2 id="whos-teaching" className="font-display text-lead font-heavy">
            <ContentText value={heading} />
          </h2>
          <p>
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
