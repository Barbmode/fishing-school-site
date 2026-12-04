import { ContentText } from "@/components/content-text";
import type { Question } from "@/content";

/**
 * Questions that each open to show their answer and close again. They are the
 * browser's own disclosure elements, so they work by keyboard (Tab to reach,
 * Enter or Space to open and close) and without script, and the browser's
 * find-in-page searches the answers too.
 */
export function QuestionList({ questions }: { questions: readonly Question[] }) {
  return (
    <ul className="max-w-measure border-t border-rule">
      {questions.map(({ question, answer }, index) => (
        <li key={index} className="border-b border-rule">
          <details>
            {/* Tall enough to tap (see --spacing-touch). */}
            <summary className="cursor-pointer py-stack font-bold">
              <ContentText value={question} />
            </summary>
            <div className="flex flex-col gap-stack pb-stack">
              {answer.map((paragraph, number) => (
                <p key={number}>
                  <ContentText value={paragraph} />
                </p>
              ))}
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}
