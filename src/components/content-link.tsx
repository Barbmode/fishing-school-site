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
    return (
      <span className={className}>
        {children}
        {children && " "}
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
