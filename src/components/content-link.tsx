import type { ReactNode } from "react";

import { ContentText } from "@/components/content-text";
import { isPlaceholder } from "@/content";

type ContentLinkProps = {
  /** The content value the link is made from: a web address, an email address, and so on. */
  value: string;
  /** Where the link goes. Defaults to the value itself. */
  href?: string;
  /** What the link says. Defaults to the value itself. */
  children?: ReactNode;
  className?: string;
};

/**
 * A link made from a content value. While the value is still a placeholder
 * there is nowhere to link to, so it shows the highlighted placeholder instead.
 */
export function ContentLink({ value, href, children, className }: ContentLinkProps) {
  if (isPlaceholder(value)) {
    if (!children) {
      return (
        <span className={className}>
          <ContentText value={value} />
        </span>
      );
    }
    // The link's words keep their look, such as a button's, and the
    // placeholder sits beside them, dropping under them when there's no
    // room, rather than inside a button, where it would bend the button's shape.
    return (
      <span className="inline-flex flex-wrap items-center gap-x-snug gap-y-tight">
        <span className={className}>{children}</span>{" "}
        <ContentText value={value} />
      </span>
    );
  }
  return (
    <a href={href ?? value} className={className}>
      {children ?? value}
    </a>
  );
}
