import type { Metadata } from "next";

import { ContentText } from "@/components/content-text";
import { QuestionList } from "@/components/question-list";
import { content } from "@/content";

export function generateMetadata(): Metadata {
  return { title: content.questions().title };
}

/** Every question, grouped by topic, in the order of the questions file. */
export default function QuestionsPage() {
  const { title, topics } = content.questions();

  return (
    <div className="mx-auto max-w-page px-gutter py-section">
      <h1 className="text-display font-bold desktop:text-display-wide">
        <ContentText value={title} />
      </h1>

      {topics.map(({ topic, questions }, index) => {
        const id = `topic-${index + 1}`;
        return (
          <section key={id} aria-labelledby={id} className="mt-section">
            <h2 id={id} className="mb-stack text-heading font-bold">
              <ContentText value={topic} />
            </h2>
            <QuestionList questions={questions} />
          </section>
        );
      })}
    </div>
  );
}
