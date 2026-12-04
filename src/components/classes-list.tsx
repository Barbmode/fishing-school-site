import type { Metadata } from "next";
import Link from "next/link";

import { ContentText } from "@/components/content-text";
import { SubjectTiles } from "@/components/subject-tiles";
import { classesViews, content, type ClassesView } from "@/content";
import { classesViewHref } from "@/navigation";
import { pageMetadata } from "@/page-metadata";

/**
 * The title and description of one view of the classes list. A group's view
 * is described by the line on its door on the home page, which leads to it;
 * the view of every class by the school's description.
 */
export function classesListMetadata(view: ClassesView): Metadata {
  const { doors } = content.homePage().whosLearning;
  return pageMetadata({
    title: content.classesPage().views[view].title,
    description: view === "everyone" ? undefined : doors[view].description,
    href: classesViewHref(view),
  });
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
