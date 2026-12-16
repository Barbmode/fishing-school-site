import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { content, type Location, type Undecided } from "@/content";
import { placeHref, whereWeMeetHref } from "@/navigation";

/**
 * A class page's "Where it meets": the place the class meets, then a link to
 * its directions and parking on Where we meet. While the place is undecided
 * its placeholder shows, and the link goes to the page's top.
 */
export function WhereItMeets({ location }: { location: Location | Undecided }) {
  const { heading, link } = content.locationsPage().classPage;
  const undecided = "placeholder" in location;

  return (
    <section aria-labelledby="where-it-meets" className="mt-section">
      <h2 id="where-it-meets" className="mb-stack text-heading font-heavy">
        <ContentText value={heading} />
      </h2>
      <p className="text-lead">
        <ContentText value={undecided ? location.placeholder : location.name} />
      </p>
      <p className="mt-snug">
        <Link
          href={undecided ? whereWeMeetHref : placeHref(location.id)}
          className={textLink}
        >
          <ContentText value={link} />
        </Link>
      </p>
    </section>
  );
}
