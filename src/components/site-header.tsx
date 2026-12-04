import Link from "next/link";

import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { solidButton } from "@/components/link-styles";
import { SiteNav } from "@/components/site-nav";
import { content } from "@/content";
import { pages } from "@/navigation";

export function SiteHeader() {
  const { schoolName, signUpUrl } = content.siteSettings();

  return (
    <header className="border-b border-rule">
      <SiteNav
        brand={
          <Link
            href="/"
            className="flex min-h-touch items-center text-lead font-bold"
          >
            <ContentText value={schoolName} />
          </Link>
        }
      >
        <ul className="flex flex-col gap-tight desktop:flex-row desktop:items-center desktop:gap-gutter">
          {pages.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex min-h-touch min-w-touch items-center hover:underline"
              >
                {label}
              </Link>
            </li>
          ))}
          <li>
            <ContentLink value={signUpUrl} className={solidButton}>
              See all dates
            </ContentLink>
          </li>
        </ul>
      </SiteNav>
    </header>
  );
}
