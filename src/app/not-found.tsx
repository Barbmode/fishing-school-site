import type { Metadata } from "next";
import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { content } from "@/content";
import { pageMetadata } from "@/page-metadata";

// No address of its own: it shows for any address with no page.
export const metadata: Metadata = pageMetadata({
  title: content.notFoundPage().title,
});

export default function NotFound() {
  const { heading, message } = content.notFoundPage();

  return (
    <section
      aria-labelledby="not-found"
      className="mx-auto max-w-page px-gutter py-section"
    >
      <div className="max-w-measure">
        <h1 id="not-found" className="text-display font-bold">
          <ContentText value={heading} />
        </h1>
        <p className="mt-stack text-lead">
          <ContentText value={message} />
        </p>
        <ul className="mt-stack flex flex-col gap-tight">
          <li>
            <Link href="/" className={textLink}>
              Go to the home page
            </Link>
          </li>
          <li>
            <Link href="/classes" className={textLink}>
              See all our classes
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
