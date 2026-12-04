import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { SeeAllDates } from "@/components/see-all-dates";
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
                className="flex min-h-touch items-center hover:underline"
              >
                {label}
              </Link>
            </li>
          ))}
          <li>
            <SeeAllDates signUpUrl={signUpUrl} />
          </li>
        </ul>
      </SiteNav>
    </header>
  );
}
