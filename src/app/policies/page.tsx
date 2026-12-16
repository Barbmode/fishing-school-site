import type { Metadata } from "next";

import { ContentText } from "@/components/content-text";
import { Markdown } from "@/components/markdown";
import { content } from "@/content";
import { policiesHref } from "@/navigation";
import { pageMetadata } from "@/page-metadata";

export function generateMetadata(): Metadata {
  const { title, intro } = content.policiesPage();
  return pageMetadata({ title, description: intro, href: policiesHref });
}

/**
 * Waiver and policies: the waiver, privacy and photo consent, each its own
 * section with its own address, such as /policies#privacy.
 */
export default function PoliciesPage() {
  const { title, intro } = content.policiesPage();

  return (
    <div className="mx-auto flex max-w-page flex-col gap-section px-gutter py-section">
      <div className="flex max-w-measure flex-col gap-stack">
        <h1 className="text-display font-bold desktop:text-display-wide">
          <ContentText value={title} />
        </h1>
        <p className="text-lead">
          <ContentText value={intro} />
        </p>
      </div>

      {content.policies().map(({ id, title, body }) => (
        <section
          key={id}
          id={id}
          aria-labelledby={`${id}-heading`}
          className="flex flex-col gap-stack"
        >
          <h2 id={`${id}-heading`} className="text-heading font-heavy">
            <ContentText value={title} />
          </h2>
          <Markdown text={body} headingLevel={3} />
        </section>
      ))}
    </div>
  );
}
