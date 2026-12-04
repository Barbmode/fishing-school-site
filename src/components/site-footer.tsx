import Link from "next/link";

import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { content, type SiteSettings } from "@/content";
import { pages } from "@/navigation";

export function SiteFooter() {
  const { schoolName, area, phone, email, merchandiseLine } =
    content.siteSettings();

  return (
    <footer className="border-t border-rule bg-band-tint">
      <div className="mx-auto grid max-w-page gap-gutter px-gutter py-section desktop:grid-cols-3 desktop:gap-section">
        <div className="flex flex-col gap-tight">
          <p className="font-bold">
            <ContentText value={schoolName} />
          </p>
          <p>
            <ContentText value={area} />
          </p>
        </div>

        <address className="flex flex-col gap-tight not-italic">
          <PhoneNumber phone={phone} />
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

/** "Text or call" and the number, with call and text links once the number is real. */
function PhoneNumber({ phone }: { phone: SiteSettings["phone"] }) {
  // Screen readers hear each link on its own, so its name carries the number.
  const number = <span className="sr-only"> {phone.display}</span>;

  return (
    <>
      <p>
        Text or call <ContentText value={phone.display} />
      </p>
      {phone.dial && (
        <p className="flex gap-gutter">
          <a href={`tel:${phone.dial}`} className={textLink}>
            Call{number}
          </a>
          <a href={`sms:${phone.dial}`} className={textLink}>
            Text{number}
          </a>
        </p>
      )}
    </>
  );
}
