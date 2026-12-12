import Link from "next/link";

import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { solidButton } from "@/components/link-styles";
import { SiteNav } from "@/components/site-nav";
import { content } from "@/content";
import { menuPages } from "@/navigation";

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
                className="flex min-h-touch min-w-touch items-center whitespace-nowrap hover:underline"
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
