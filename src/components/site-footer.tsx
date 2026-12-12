import Link from "next/link";

import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { PhoneLinks } from "@/components/phone-links";
import { content } from "@/content";
import { pages } from "@/navigation";

export function SiteFooter() {
  const { schoolName, schoolLine, area, phone, email, merchandiseLine } =
    content.siteSettings();

  return (
    <footer className="border-t border-rule bg-band-tint">
      <div className="mx-auto grid max-w-page gap-gutter px-gutter py-section desktop:grid-cols-3 desktop:gap-section">
        <div className="flex flex-col gap-tight">
          <p>
            <span className="font-bold">
              <ContentText value={schoolName} />
            </span>
            {schoolLine ? (
              <>
                {" "}
                {/* Moves whole to the next line when it doesn't fit beside the name. */}
                <span className="inline-block">
                  <ContentText value={schoolLine} />
                </span>
              </>
            ) : null}
          </p>
          <p>
            <ContentText value={area} />
          </p>
        </div>

        <address className="flex flex-col gap-tight not-italic">
          <p>
            Text or call <ContentText value={phone.display} />
          </p>
          <PhoneLinks
            phone={phone}
            className="flex gap-gutter"
            linkClassName={textLink}
          />
          <p>
            <ContentLink
              value={email}
              href={`mailto:${email}`}
              className={textLink}
            />
          </p>
        </address>

        <nav aria-label="Footer">
          <ul className="flex flex-col gap-tight">
            {pages.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className={textLink}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <p className="text-label desktop:col-span-3">
          <ContentText value={merchandiseLine} />
        </p>
      </div>
    </footer>
  );
}
