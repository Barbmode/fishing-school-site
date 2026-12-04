import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { content, isPlaceholder, type SiteSettings } from "@/content";
import { pages } from "@/navigation";

const touchLink = "inline-flex min-h-touch items-center underline";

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
          {isPlaceholder(email) ? (
            <p>
              <ContentText value={email} />
            </p>
          ) : (
            <a href={`mailto:${email}`} className={touchLink}>
              {email}
            </a>
          )}
        </address>

        <nav aria-label="Footer">
          <ul className="flex flex-col gap-tight">
            {pages.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className={touchLink}>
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
  return (
    <>
      <p>
        Text or call <ContentText value={phone.text} />
      </p>
      {phone.dial && (
        <p className="flex gap-gutter">
          <a href={`tel:${phone.dial}`} className={touchLink}>
            Call
          </a>
          <a href={`sms:${phone.dial}`} className={touchLink}>
            Text
          </a>
        </p>
      )}
    </>
  );
}
