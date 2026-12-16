import Link from "next/link";

import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { SchoolMark } from "@/components/school-mark";
import { TextOrCall } from "@/components/text-or-call";
import { content } from "@/content";
import { pages } from "@/navigation";

export function SiteFooter() {
  const { schoolName, schoolLine, area, phone, email, merchandiseLine } =
    content.siteSettings();

  return (
    <footer className="bg-ink text-ground">
      <div className="mx-auto grid max-w-page gap-gutter px-gutter py-section desktop:grid-cols-3 desktop:gap-section">
        <div className="flex flex-col gap-tight">
          <SchoolMark onDark className="mb-snug h-mark w-auto self-start" />
          <p>
            <span className="font-display text-lead font-heavy">
              <ContentText value={schoolName} />
            </span>
            {schoolLine && (
              <>
                {" "}
                {/* Moves whole to the next line when it doesn't fit beside the name. */}
                <span className="inline-block font-display text-lead font-heavy text-bay">
                  <ContentText value={schoolLine} />
                </span>
              </>
            )}
          </p>
          <p>
            <span className="text-on-ink-soft">
              <ContentText value={area} />
            </span>
          </p>
        </div>

        <address className="flex flex-col gap-tight not-italic">
          <TextOrCall phone={phone} />
          <p>
            <ContentLink
              value={email}
              href={`mailto:${email}`}
              className={textLink}
            />
          </p>
        </address>

        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-gutter">
            {pages.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className={textLink}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <p className="border-t border-ink-line pt-stack text-label text-on-ink-soft desktop:col-span-3">
          <ContentText value={merchandiseLine} />
        </p>
      </div>
    </footer>
  );
}
