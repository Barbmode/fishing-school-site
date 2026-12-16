import Link from "next/link";

import { ContentLink } from "@/components/content-link";
import { ContentText } from "@/components/content-text";
import { EmailCaptureForm } from "@/components/email-capture-form";
import { solidButton, textLink } from "@/components/link-styles";
import { QuestionList } from "@/components/question-list";
import { TextOrCall } from "@/components/text-or-call";
import { content } from "@/content";
import { policyHref, questionsHref } from "@/navigation";

/**
 * The section that closes the home page: the featured questions and a link
 * to all of them on one side, and beside them the box for booking (see
 * DateBox). On a phone the box comes after the questions. With no featured
 * questions, the box is alone. Named by its first heading.
 */
export function ClosingSection() {
  const { onHome, allQuestionsLink } = content.questions();
  const featured = content.featuredQuestions();
  const hasQuestions = featured.length > 0;

  return (
    <section
      aria-labelledby={hasQuestions ? "common-questions" : "pick-a-date"}
      className={`mx-auto grid max-w-page items-start gap-section px-gutter py-section desktop:py-section-wide ${hasQuestions ? "desktop:grid-cols-3" : ""}`}
    >
      {hasQuestions && (
        <div className="desktop:col-span-2">
          <h2
            id="common-questions"
            className="mb-stack text-heading font-heavy"
          >
            <ContentText value={onHome.heading} />
          </h2>
          <QuestionList questions={featured} />
          <p className="mt-stack">
            <Link href={questionsHref} className={textLink}>
              <ContentText value={allQuestionsLink} />
            </Link>
          </p>
        </div>
      )}
      <DateBox />
    </section>
  );
}

/**
 * The box at the end of the home page: "Pick a date", with one line and the
 * "See all dates" button; then, while the emailCapture site setting switches
 * it on, the "Email me new dates" form for visitors who find no date that
 * works; then "Text or call" and the school's number. While the form is
 * switched off, nothing of it is on the page.
 */
function DateBox() {
  const { heading, text } = content.homePage().pickADate;
  const { signUpUrl, emailCapture, phone } = content.siteSettings();

  return (
    <div
      role="group"
      aria-labelledby="pick-a-date"
      className="flex flex-col items-start gap-stack rounded-panel border-t-4 border-bay bg-band-tint p-gutter desktop:p-section"
    >
      <h2 id="pick-a-date" className="text-heading font-heavy">
        <ContentText value={heading} />
      </h2>
      <p className="text-lead">
        <ContentText value={text} />
      </p>
      <ContentLink value={signUpUrl} className={solidButton}>
        See all dates
      </ContentLink>
      {emailCapture && <EmailCapture />}
      <div className="flex flex-col gap-tight border-t border-rule pt-stack self-stretch">
        <TextOrCall phone={phone} />
      </div>
    </div>
  );
}

/** The "Email me new dates" form, with the words around it from content. */
function EmailCapture() {
  const words = content.emailCapture();
  const privacyLineId = "email-capture-privacy";

  return (
    <div
      role="group"
      aria-labelledby="email-capture"
      className="flex flex-col gap-stack self-stretch border-t border-rule pt-stack"
    >
      <h3 id="email-capture" className="text-lead font-bold">
        <ContentText value={words.heading} />
      </h3>
      <p>
        <ContentText value={words.text} />
      </p>
      <EmailCaptureForm
        label={<ContentText value={words.label} />}
        describedBy={privacyLineId}
        confirmation={<ContentText value={words.confirmation} />}
        failure={<ContentText value={words.failure} />}
      />
      <p className="text-label">
        <span id={privacyLineId}>
          <ContentText value={words.privacyLine} />
        </span>{" "}
        <Link href={policyHref("privacy")} className={textLink}>
          <ContentText value={words.privacyLink} />
        </Link>
      </p>
    </div>
  );
}
