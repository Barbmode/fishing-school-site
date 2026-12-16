import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ClassDetail } from "@/components/class-detail";
import { ClassQuestions } from "@/components/class-questions";
import { ClassVersionList } from "@/components/class-version-list";
import { ContentText } from "@/components/content-text";
import { CountsToward } from "@/components/counts-toward";
import { textLink } from "@/components/link-styles";
import { PhotoSlot } from "@/components/photo-slot";
import { SignUpBox } from "@/components/sign-up-box";
import { TakeNext } from "@/components/take-next";
import { WhereItMeets } from "@/components/where-it-meets";
import { WhoTeaches } from "@/components/who-teaches";
import { content } from "@/content";
import { classesViewHref, subjectHref } from "@/navigation";
import { pageMetadata } from "@/page-metadata";

type ClassPageProps = PageProps<"/classes/[subject]">;

/** One page per subject, each built ahead of time. */
export function generateStaticParams() {
  return content.subjects().map(({ slug }) => ({ subject: slug }));
}

/** The subject a page is for. An address with no subject shows "page not found". */
async function subjectFor({ params }: ClassPageProps) {
  const subject = content.subject((await params).subject);
  if (!subject) notFound();
  return subject;
}

export async function generateMetadata(
  props: ClassPageProps,
): Promise<Metadata> {
  const { slug, name, summary } = await subjectFor(props);
  return pageMetadata({
    title: name,
    description: summary,
    href: subjectHref(slug),
  });
}

/** Where "See dates and sign up" scrolls to when there are several class versions. */
const pickYourClassId = "pick-your-class";

export default async function ClassPage(props: ClassPageProps) {
  const {
    slug,
    name,
    summary,
    photo,
    versions,
    whatYoullLearn,
    whatToBring,
    whatWeProvide,
    safetyAndWeather,
    instructors,
    level,
    location,
    takeNext,
  } = await subjectFor(props);
  const words = content.classPage();
  const { pickYourClass } = words;
  const { ageRange } = content.homePage().whosLearning.doors.kids;

  return (
    // On desktop, the main column with the sign-up box beside it. On a phone,
    // the sign-up box comes last so its bar stops above the footer.
    <div className="mx-auto max-w-page px-gutter pt-section desktop:grid desktop:grid-cols-main-and-aside desktop:items-start desktop:gap-section desktop:pb-section">
      <div className="flex flex-col gap-stack pb-section desktop:pb-flush">
        <p>
          <Link href={classesViewHref("everyone")} className={textLink}>
            <span aria-hidden="true">←&nbsp;</span>All classes
          </Link>
        </p>
        <h1 className="text-display font-bold desktop:text-display-wide">
          <ContentText value={name} />
        </h1>
        <p className="max-w-measure text-lead">
          <ContentText value={summary} />
        </p>
        <PhotoSlot
          photo={photo}
          // The main column on desktop, beside the sign-up box; full width on
          // a phone. Keep in step with --container-page and --container-aside
          // in globals.css.
          sizes="(min-width: 60rem) 47rem, 100vw"
          preload
        />

        <section
          id={pickYourClassId}
          aria-labelledby={`${pickYourClassId}-heading`}
          className="mt-section"
        >
          <h2
            id={`${pickYourClassId}-heading`}
            className="mb-stack text-heading font-heavy"
          >
            <ContentText value={pickYourClass.heading} />
          </h2>
          <ClassVersionList
            versions={versions}
            words={pickYourClass.versions}
            kidsAgeRange={ageRange}
          />
        </section>

        <ClassDetail
          id="what-youll-learn"
          heading={words.whatYoullLearn.heading}
          items={whatYoullLearn}
          className="mt-section"
        />
        {/* With "What you'll learn", or in its place when the subject has none. */}
        <div className={whatYoullLearn.length > 0 ? undefined : "mt-section"}>
          <CountsToward level={level} />
        </div>
        {(whatToBring.length > 0 || whatWeProvide.length > 0) && (
          // Side by side on desktop, one under the other on a phone.
          <div className="mt-section grid gap-section desktop:grid-cols-2 desktop:gap-gutter">
            <ClassDetail
              id="what-to-bring"
              heading={words.whatToBring.heading}
              items={whatToBring}
            />
            <ClassDetail
              id="what-we-provide"
              heading={words.whatWeProvide.heading}
              items={whatWeProvide}
            />
          </div>
        )}
        <ClassDetail
          id="safety-and-weather"
          heading={words.safetyAndWeather.heading}
          items={safetyAndWeather}
          className="mt-section"
        />
        <WhoTeaches instructors={instructors} />
        <WhereItMeets location={location} />
        <ClassQuestions slug={slug} />
        {takeNext && (
          <TakeNext
            id="what-to-take-next"
            heading={words.takeNext.heading}
            subject={takeNext}
            className="mt-section"
          />
        )}
      </div>

      <SignUpBox versions={versions} pickYourClassId={pickYourClassId} />
    </div>
  );
}
