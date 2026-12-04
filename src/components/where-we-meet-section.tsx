import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { PhotoSlot } from "@/components/photo-slot";
import { content } from "@/content";
import { whereWeMeetHref } from "@/navigation";

/**
 * The home page's "Where we meet": a map or photo, the names of the places
 * classes meet and a link to their directions and parking. On desktop the
 * map sits beside the names.
 */
export function WhereWeMeetSection() {
  const { heading, photo, link } = content.locationsPage().home;
  const locations = content.locations();

  return (
    <section
      aria-labelledby="where-we-meet"
      className="mx-auto max-w-page px-gutter py-section"
    >
      <h2 id="where-we-meet" className="mb-stack text-heading font-bold">
        <ContentText value={heading} />
      </h2>
      <div className="grid gap-stack desktop:grid-cols-2 desktop:items-center desktop:gap-section">
        <PhotoSlot
          photo={photo}
          // Half the page width on desktop, full width on a phone. Keep in
          // step with --breakpoint-desktop and --container-page in globals.css.
          sizes="(min-width: 60rem) 36rem, 100vw"
        />
        <div className="flex flex-col items-start gap-stack">
          <ul className="flex flex-col gap-snug text-lead">
            {locations.map(({ id, name }) => (
              <li key={id}>
                <ContentText value={name} />
              </li>
            ))}
          </ul>
          <Link href={whereWeMeetHref} className={textLink}>
            <ContentText value={link} />
          </Link>
        </div>
      </div>
    </section>
  );
}
