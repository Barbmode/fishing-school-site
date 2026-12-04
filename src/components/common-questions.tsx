import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { textLink } from "@/components/link-styles";
import { QuestionList } from "@/components/question-list";
import { content } from "@/content";
import { questionsHref } from "@/navigation";

/**
 * The home page's common questions: the featured questions, then a link to
 * all of them. The heading sits beside the list on desktop, above it on a
 * phone. With no featured questions, the section is left out.
 */
export function CommonQuestions() {
  const { onHome, allQuestionsLink } = content.questions();
  const featured = content.featuredQuestions();
  if (featured.length === 0) return null;

  return (
    <section
      aria-labelledby="common-questions"
      className="mx-auto grid max-w-page items-start gap-stack px-gutter py-section desktop:grid-cols-3 desktop:gap-section"
    >
      <h2 id="common-questions" className="text-heading font-bold">
        <ContentText value={onHome.heading} />
      </h2>
      <div className="desktop:col-span-2">
        <QuestionList questions={featured} />
        <p className="mt-stack">
          <Link href={questionsHref} className={textLink}>
            <ContentText value={allQuestionsLink} />
          </Link>
        </p>
      </div>
    </section>
  );
}
