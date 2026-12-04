import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { CredentialList } from "@/components/credential-list";
import { textLink } from "@/components/link-styles";
import { PhotoSlot } from "@/components/photo-slot";
import { content } from "@/content";
import { aboutHref } from "@/navigation";

/**
 * The home page's "Who's teaching": a photo, a few sentences about who runs
 * the school, the credentials there are to show, and a link to About us.
 * On desktop the photo sits beside the words.
 */
export function WhosTeaching() {
  const { heading, text, photo, aboutLink } = content.homePage().whosTeaching;
  const credentials = content.credentials();

  return (
    <section
      aria-labelledby="whos-teaching"
      className="mx-auto max-w-page px-gutter py-section"
    >
      <h2 id="whos-teaching" className="mb-stack text-heading font-bold">
        <ContentText value={heading} />
      </h2>
      <div className="grid gap-stack desktop:grid-cols-2 desktop:items-start desktop:gap-section">
        <PhotoSlot
          photo={photo}
          // Half the page width on desktop, full width on a phone. Keep in
          // step with --breakpoint-desktop and --container-page in globals.css.
          sizes="(min-width: 60rem) 36rem, 100vw"
        />
        <div className="flex max-w-measure flex-col items-start gap-stack">
          <p className="text-lead">
            <ContentText value={text} />
          </p>
          {credentials.credentials.length > 0 && (
            <div className="flex flex-col gap-snug">
              <h3 className="font-bold">
                <ContentText value={credentials.heading} />
              </h3>
              <CredentialList credentials={credentials.credentials} />
            </div>
          )}
          <Link href={aboutHref} className={textLink}>
            <ContentText value={aboutLink} />
          </Link>
        </div>
      </div>
    </section>
  );
}
