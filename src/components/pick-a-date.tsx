import Link from "next/link";

import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { EmailCaptureForm } from "@/components/email-capture-form";
import { solidButton, textLink } from "@/components/link-styles";
import { content } from "@/content";
import { policyHref } from "@/navigation";

/**
 * The end of the home page: "Pick a date", with one line and the "See all
 * dates" button, then, while the emailCapture site setting switches it on,
 * the "Email me new dates" form for visitors who find no date that works.
 * On desktop the two sit side by side. While it is switched off, nothing of
 * the form is on the page.
 */
export function PickADate() {
  const { heading, text } = content.homePage().pickADate;
  const { signUpUrl, emailCapture } = content.siteSettings();

  return (
    <div
      className={`mx-auto grid max-w-page items-start gap-section px-gutter pb-section ${emailCapture ? "desktop:grid-cols-2" : ""}`}
    >
      <section
        aria-labelledby="pick-a-date"
        className="flex flex-col items-start gap-stack"
      >
        <h2 id="pick-a-date" className="text-heading font-bold">
          <ContentText value={heading} />
        </h2>
        <p className="max-w-measure text-lead">
          <ContentText value={text} />
        </p>
        <ContentLink value={signUpUrl} className={solidButton}>
          See all dates
        </ContentLink>
      </section>
      {emailCapture && <EmailCaptureSection />}
    </div>
  );
}

/** The "Email me new dates" form, with the words around it from content. */
function EmailCaptureSection() {
  const words = content.emailCapture();
  const privacyLineId = "email-capture-privacy";

  return (
    <section aria-labelledby="email-capture" className="flex flex-col gap-stack">
      <h2 id="email-capture" className="text-heading font-bold">
        <ContentText value={words.heading} />
      </h2>
      <p className="max-w-measure">
        <ContentText value={words.text} />
      </p>
      <EmailCaptureForm
        label={<ContentText value={words.label} />}
        describedBy={privacyLineId}
        confirmation={<ContentText value={words.confirmation} />}
        failure={<ContentText value={words.failure} />}
      />
      <p className="max-w-measure text-label">
        <span id={privacyLineId}>
          <ContentText value={words.privacyLine} />
        </span>{" "}
        <Link href={policyHref("privacy")} className={textLink}>
          <ContentText value={words.privacyLink} />
        </Link>
      </p>
    </section>
  );
}
