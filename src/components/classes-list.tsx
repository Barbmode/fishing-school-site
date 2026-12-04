import type { Metadata } from "next";
import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { SubjectTiles } from "@/components/subject-tiles";
import { classesViews, content, type ClassesView } from "@/content";
import { classesViewHref } from "@/navigation";

/** The browser tab's title for one view of the classes list. */
export function classesListMetadata(view: ClassesView): Metadata {
  return { title: content.classesPage().views[view].title };
}

/**
 * One view of the classes list: every subject, or only the subjects with a
 * class for one group. Each view is its own page, so switching views is a
 * plain link and works without script.
 */
export function ClassesList({ view }: { view: ClassesView }) {
  const { views, noClasses } = content.classesPage();
  const subjects = content.subjects(view);

  return (
    <div className="mx-auto max-w-page px-gutter py-section">
      <h1 className="text-display font-bold desktop:text-display-wide">
        <ContentText value={views[view].title} />
      </h1>

      <nav aria-label="Who the classes are for" className="mt-stack">
        <ul className="flex flex-wrap gap-x-gutter">
          {classesViews.map((each) => {
            const current = each === view;
            return (
              <li key={each}>
                <Link
                  href={classesViewHref(each)}
                  aria-current={current ? "page" : undefined}
                  className={`inline-flex min-h-touch min-w-touch items-center ${current ? "font-bold" : "underline"}`}
                >
                  <ContentText value={views[each].label} />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-section">
        {subjects.length > 0 ? (
          <SubjectTiles subjects={subjects} headingLevel={2} />
        ) : (
          <p className="max-w-measure text-lead">
            <ContentText value={noClasses} />
          </p>
        )}
      </div>
    </div>
  );
}
