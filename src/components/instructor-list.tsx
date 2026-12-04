import { ContentText } from "@/components/content-text";
import { PhotoSlot } from "@/components/photo-slot";
import type { Instructor } from "@/content";

type InstructorListProps = {
  instructors: readonly Instructor[];
};

/**
 * One row per instructor, as on a class page: a small photo beside their
 * name and one line about them. Names are level 3 headings, under the
 * section's own heading.
 */
export function InstructorRows({ instructors }: InstructorListProps) {
  return (
    <ul className="flex flex-col gap-stack">
      {instructors.map(({ id, name, about, photo }) => (
        <li key={id} className="flex items-start gap-gutter">
          <div className="w-portrait shrink-0">
            {/* Keep in step with --container-portrait in globals.css. */}
            <PhotoSlot photo={photo} sizes="10rem" />
          </div>
          <div className="flex flex-col gap-tight">
            <h3 className="text-lead font-bold">
              <ContentText value={name} />
            </h3>
            <p>
              <ContentText value={about} />
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Every instructor, as on About us: a photo above each one's name and one
 * line about them. Three across on desktop, one under another on a phone.
 * Names are level 3 headings, under the section's own heading.
 */
export function InstructorCards({ instructors }: InstructorListProps) {
  return (
    <ul className="grid gap-section desktop:grid-cols-3 desktop:gap-gutter">
      {instructors.map(({ id, name, about, photo }) => (
        <li key={id} className="flex flex-col gap-snug">
          <PhotoSlot
            photo={photo}
            // A third of the page on desktop, full width on a phone. Keep in
            // step with --breakpoint-desktop and --container-page in globals.css.
            sizes="(min-width: 60rem) 23rem, 100vw"
          />
          <h3 className="text-lead font-bold">
            <ContentText value={name} />
          </h3>
          <p>
            <ContentText value={about} />
          </p>
        </li>
      ))}
    </ul>
  );
}
