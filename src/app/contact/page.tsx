import type { Metadata } from "next";

import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { outlineButton, textLink } from "@/components/link-styles";
import { PhoneLinks } from "@/components/phone-links";
import { content } from "@/content";
import { contactHref } from "@/navigation";
import { pageMetadata } from "@/page-metadata";

export function generateMetadata(): Metadata {
  const { title, intro } = content.contactPage();
  return pageMetadata({ title, description: intro, href: contactHref });
}

/**
 * Contact: the phone number, with buttons to call or text it, and the email
 * address. Both come from the site settings, so they match the footer.
 */
export default function ContactPage() {
  const { title, intro, ...headings } = content.contactPage();
  const { phone, email } = content.siteSettings();

  return (
    <div className="mx-auto flex max-w-page flex-col gap-section px-gutter py-section">
      <div className="flex max-w-measure flex-col gap-stack">
        <h1 className="text-display font-bold desktop:text-display-wide">
          <ContentText value={title} />
        </h1>
        <p className="text-lead">
          <ContentText value={intro} />
        </p>
      </div>

      <div className="grid gap-section desktop:grid-cols-2">
        <section
          aria-labelledby="contact-phone"
          className="flex flex-col gap-stack"
        >
          <h2 id="contact-phone" className="text-heading font-heavy">
            <ContentText value={headings.phone.heading} />
          </h2>
          <p className="text-lead">
            <ContentText value={phone.display} />
          </p>
          <PhoneLinks
            phone={phone}
            className="flex flex-wrap gap-stack"
            linkClassName={outlineButton}
          />
        </section>

        <section
          aria-labelledby="contact-email"
          className="flex flex-col gap-stack"
        >
          <h2 id="contact-email" className="text-heading font-heavy">
            <ContentText value={headings.email.heading} />
          </h2>
          <p className="text-lead">
            <ContentLink
              value={email}
              href={`mailto:${email}`}
              // An address is one long word, so it may break anywhere to fit a phone.
              className={`${textLink} break-all`}
            />
          </p>
        </section>
      </div>
    </div>
  );
}
