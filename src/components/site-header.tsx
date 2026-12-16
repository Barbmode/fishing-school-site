import Link from "next/link";

import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { solidButton } from "@/components/link-styles";
import { SchoolMark } from "@/components/school-mark";
import { SiteNav } from "@/components/site-nav";
import { content } from "@/content";
import { menuPages } from "@/navigation";

export function SiteHeader() {
  const { schoolName, signUpUrl } = content.siteSettings();

  return (
    <header className="border-b border-rule bg-ground">
      <SiteNav
        brand={
          <Link
            href="/"
            className="flex min-h-touch items-center gap-snug text-lead leading-none font-heavy max-desktop:text-body"
          >
            <SchoolMark className="h-touch w-auto shrink-0" />
            {/* On a phone the name takes two lines beside the mark, so the Menu button keeps its row. */}
            <span className="max-w-brand text-balance desktop:max-w-none">
              <ContentText value={schoolName} />
            </span>
          </Link>
        }
      >
        {/*
          On desktop the links and "See all dates" make one row beside the
          school name, or, when the name leaves no room, one row under it
          (see `pages` in src/navigation.ts). Only text enlarged past even
          that wraps, a whole link at a time, rather than run off the screen.
          A page with `menu: "phone"` is only in the phone's list.
        */}
        <ul className="flex flex-col gap-tight desktop:flex-row desktop:flex-wrap desktop:items-center desktop:gap-x-gutter desktop:gap-y-tight">
          {menuPages.map(({ href, label, menu }) => (
            <li
              key={href}
              className={menu === "phone" ? "desktop:hidden" : undefined}
            >
              <Link
                href={href}
                className="flex min-h-touch min-w-touch items-center whitespace-nowrap decoration-bay decoration-2 underline-offset-8 hover:underline"
              >
                {label}
              </Link>
            </li>
          ))}
          <li>
            <ContentLink
              value={signUpUrl}
              className={`whitespace-nowrap ${solidButton}`}
            >
              See all dates
            </ContentLink>
          </li>
        </ul>
      </SiteNav>
    </header>
  );
}
