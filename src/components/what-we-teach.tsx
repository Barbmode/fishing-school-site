import Link from "next/link";
import type { CSSProperties } from "react";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { PhotoSlot } from "@/components/photo-slot";
import { content, type Subject } from "@/content";
import { subjectHref } from "@/navigation";

/**
 * The home page's "What we teach": the subjects in content order. The first
 * leads, with a large photo above its name and line, taking about half the
 * row on desktop; the others sit beside it as rows, each a small photo
 * beside its name and line. On a phone the lead comes first, then the rows.
 * Each links to its class page.
 */
export function WhatWeTeach() {
  const { heading } = content.homePage().whatWeTeach;
  const [lead, ...others] = content.subjects();

  return (
    <section aria-labelledby="what-we-teach" className="bg-band-tint">
      <div className="mx-auto max-w-page px-gutter py-section desktop:py-section-wide">
        <h2 id="what-we-teach" className="mb-stack text-heading font-heavy">
          <ContentText value={heading} />
        </h2>
        <ul
          className="grid gap-gutter desktop:grid-cols-2 desktop:gap-x-section"
          // On desktop the lead runs down every row, so the others sit beside it.
          style={{ "--rows": Math.max(others.length, 1) } as CSSProperties}
        >
          <li className="relative flex flex-col gap-snug desktop:row-span-(--rows)">
            <PhotoSlot
              photo={lead.photo}
              // Half the page width less half the gap between the halves on
              // desktop, the page width on a phone, each less a gutter each
              // side. Keep in step with --breakpoint-desktop,
              // --container-page, --spacing-gutter and --spacing-section in
              // globals.css.
              sizes="(min-width: 72rem) 33.25rem, (min-width: 60rem) calc(50vw - 2.75rem), calc(100vw - 2.5rem)"
            />
            <SubjectWords subject={lead} />
          </li>
          {others.map((subject) => (
            <li
              key={subject.slug}
              className="relative flex items-start gap-gutter"
            >
              {/* Keep in step with --container-thumbnail and --container-portrait in globals.css. */}
              <div className="w-thumbnail shrink-0 desktop:w-portrait">
                <PhotoSlot
                  photo={subject.photo}
                  sizes="(min-width: 60rem) 10rem, 6rem"
                  small
                />
              </div>
              <SubjectWords subject={subject} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * A subject's name, linking to its class page, and its line. The link is on
 * the name, so a screen reader hears just the name, and stretches over the
 * whole item, so tapping the photo works too.
 */
function SubjectWords({ subject }: { subject: Subject }) {
  return (
    // A word too long for the space beside a small photo breaks to fit.
    <div className="flex min-w-flush flex-col gap-tight wrap-anywhere">
      <h3 className="text-lead font-bold">
        <Link
          href={subjectHref(subject.slug)}
          className={`${textLink} after:absolute after:inset-flush`}
        >
          <ContentText value={subject.name} />
        </Link>
      </h3>
      <p>
        <ContentText value={subject.summary} />
      </p>
    </div>
  );
}
