import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { QuestionList } from "@/components/question-list";
import { content } from "@/content";
import { questionsHref } from "@/navigation";

/**
 * A class page's questions: the questions about its subject, then a link to
 * all of them. With no questions about the subject, the section is left out.
 */
export function ClassQuestions({ slug }: { slug: string }) {
  const { onClassPage, allQuestionsLink } = content.questions();
  const questions = content.questionsAbout(slug);
  if (questions.length === 0) return null;

  return (
    <section
      aria-labelledby="questions-about-this-class"
      className="mt-section"
    >
      <h2
        id="questions-about-this-class"
        className="mb-stack text-heading font-heavy"
      >
        <ContentText value={onClassPage.heading} />
      </h2>
      <QuestionList questions={questions} />
      <p className="mt-stack">
        <Link href={questionsHref} className={textLink}>
          <ContentText value={allQuestionsLink} />
        </Link>
      </p>
    </section>
  );
}
