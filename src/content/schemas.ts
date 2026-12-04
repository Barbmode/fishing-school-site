import { z } from "zod";

import { isCalendarDate } from "./dates.ts";
import { isPlaceholder } from "./placeholders.ts";

/**
 * The shape of every content file. Messages here are written for the owner,
 * who reads them when a preview build fails.
 */

const text = z.string().trim().min(1, "is empty");

const urlOrPlaceholder = text.refine(
  (value) => isPlaceholder(value) || /^https:\/\/\S+$/.test(value),
  'must be a web address starting with "https://", or a placeholder such as [SIGN-UP URL]',
);

const emailOrPlaceholder = text.refine(
  (value) => isPlaceholder(value) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  "must be an email address, or a placeholder such as [EMAIL]",
);

/**
 * A US phone number with its area code, kept as written for showing, plus the
 * number to dial (`+18135550100`). It can't be dialled while it is a placeholder.
 */
const phone = text
  .transform((value) => ({
    display: value,
    dial: isPlaceholder(value) ? null : toDialNumber(value),
  }))
  .refine((value) => isPlaceholder(value.display) || value.dial !== null, {
    error:
      "must be a phone number with its area code, like (813) 555-0100, or a placeholder such as [PHONE]",
  });

/** The number to dial, or null if this isn't a US number with a real area code. */
function toDialNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  const national =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  // US area codes never start with 0 or 1.
  return /^[2-9]\d{9}$/.test(national) ? `+1${national}` : null;
}

const aspectRatio = z
  .string()
  .regex(/^[1-9]\d*:[1-9]\d*$/, 'must be written like "4:3"')
  .transform((value) => {
    const [width, height] = value.split(":").map(Number);
    return { width, height };
  });

/** What the schemas need to know about the world outside the content file. */
export type SchemaContext = {
  /** Whether a photo address such as `/photos/hero.jpg` names a real file. */
  photoExists: (src: string) => boolean;
};

/** A photo slot. With no `src` yet, the page shows a labelled panel instead. */
const photo = ({ photoExists }: SchemaContext) =>
  z.strictObject({
    description: text,
    aspectRatio,
    src: z
      .string()
      .regex(
        /^\/photos\/[\w-]+(\/[\w-]+)*\.(jpe?g|png|webp|avif)$/i,
        'must be a photo in the public/photos folder, written like "/photos/hero.jpg"',
      )
      .refine(photoExists, {
        error: (issue) =>
          `points at ${String(issue.input)}, but there is no such file in the public folder`,
      })
      .optional(),
  });

export const siteSettingsSchema = z.strictObject({
  schoolName: text,
  description: text,
  area: text,
  phone,
  email: emailOrPlaceholder,
  signUpUrl: urlOrPlaceholder,
  merchandiseLine: text,
  hideFromSearch: z.boolean(),
  emailCapture: z.boolean(),
});

/** The groups of people a class version can be for. Each has a door on the home page and a view of the classes list. */
export const audiences = ["adults", "families", "kids"] as const;
export type Audience = (typeof audiences)[number];

/** The views of the classes list: every subject, or one audience's. */
export const classesViews = ["everyone", ...audiences] as const;
export type ClassesView = (typeof classesViews)[number];

/** A door on the home page, leading to one audience's view of the classes list. */
const door = z.strictObject({ title: text, description: text });

/**
 * The kids' ages, shown as "Ages <range>". A bare number such as 12 counts as
 * text, and a leading "Ages" is dropped so the page doesn't say it twice.
 */
const ageRange = z
  .preprocess(
    (value) => (typeof value === "number" ? String(value) : value),
    text,
  )
  .transform((value) => value.replace(/^ages\s+/i, ""));

export const homePageSchema = (context: SchemaContext) =>
  z.strictObject({
    headline: text,
    supportingLine: text,
    whosLearning: z.strictObject({
      heading: text,
      doors: z.strictObject({
        adults: door,
        families: door,
        kids: z.strictObject({ ...door.shape, ageRange }),
      }),
    }),
    whatWeTeach: z.strictObject({ heading: text }),
    hero: photo(context),
  });

/**
 * A subject's name in the "subjects" list, which is also its file name and
 * its web address: `running-a-boat` is `content/subjects/running-a-boat.yaml`
 * and `/classes/running-a-boat`.
 */
const subjectSlug = z
  .string()
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    'must be written in small letters, numbers and hyphens, like "running-a-boat"',
  )
  .refine((slug) => !(audiences as readonly string[]).includes(slug), {
    error: ({ input }) =>
      `can't be "${String(input)}", because /classes/${String(input)} is the classes list for ${String(input)}`,
  });

const classesView = z.strictObject({ label: text, title: text });

/** The order of the subjects across the site, as the classes list gives it. */
const subjectList = z
  .array(subjectSlug)
  .min(1, "must list at least one subject")
  .superRefine((slugs, context) => {
    slugs.forEach((slug, index) => {
      if (slugs.indexOf(slug) < index) {
        context.addIssue({
          code: "custom",
          path: [index],
          input: slug,
          message: `repeats "${slug}"; list each subject once`,
        });
      }
    });
  });

/**
 * Just the subject list from the classes list's file, so a mistake elsewhere
 * in that file doesn't hide problems in the subjects' own files.
 */
export const subjectListSchema = z.object({ subjects: subjectList });

/** The classes list's words, and the order of the subjects across the site. */
export const classesPageSchema = z.strictObject({
  subjects: subjectList,
  views: z.strictObject({
    everyone: classesView,
    adults: classesView,
    families: classesView,
    kids: classesView,
  }),
  noClasses: text,
});

/**
 * A class version's starting price, shown as "From $95": how it is shown, and
 * its amount in dollars for finding the lowest. While the price is a
 * placeholder it is shown as written and has no amount.
 */
const startingPrice = z.unknown().transform((value, context) => {
  if (typeof value === "string" && isPlaceholder(value.trim())) {
    return { display: value.trim(), dollars: null };
  }
  const dollars = toDollars(value);
  if (dollars === null) {
    context.addIssue({
      code: "custom",
      input: value,
      message:
        value === null
          ? "is empty"
          : "must be a price in dollars, like 95 or $1,200, or a placeholder such as [PRICE]",
    });
    return z.NEVER;
  }
  return { display: formatDollars(dollars), dollars };
});

/**
 * An amount in dollars, written as a number (95, 49.50) or as text with a
 * dollar sign and commas ("$1,200"), or null if it isn't a price.
 */
function toDollars(value: unknown) {
  let amount: number | null = null;
  if (typeof value === "number") amount = value;
  if (
    typeof value === "string" &&
    /^\$?(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(value.trim())
  ) {
    amount = Number(value.trim().replace(/[$,]/g, ""));
  }
  // A price is more than nothing, in whole cents. Rounding takes off the
  // tiny errors of numbers like 0.1, so it is shown as it is compared.
  const wholeCents =
    amount !== null && Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6;
  return amount !== null && amount > 0 && wholeCents
    ? Math.round(amount * 100) / 100
    : null;
}

/** "$95", "$1,200" or "$49.50": cents only when there are some. */
function formatDollars(dollars: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2,
  }).format(dollars);
}

/** One way to take a subject's class, such as the kids' camp. */
const classVersion = z.strictObject({
  audience: z.enum(audiences, {
    error: "must be adults, families or kids",
  }),
  length: text,
  startingPrice: startingPrice.optional(),
  signUpUrl: urlOrPlaceholder,
});

/** A subject the school teaches, with the ways to take its class. Its file name is its slug. */
export const subjectSchema = (context: SchemaContext) =>
  z.strictObject({
    name: text,
    summary: text,
    photo: photo(context),
    versions: z
      .array(classVersion)
      .min(1, "needs at least one class version")
      .superRefine((versions, context) => {
        const groups = versions.map(({ audience }) => audience);
        groups.forEach((audience, index) => {
          if (groups.indexOf(audience) < index) {
            context.addIssue({
              code: "custom",
              path: [index, "audience"],
              input: audience,
              message: `repeats "${audience}"; a subject has one class version for each group`,
            });
          }
        });
      }),
  });

/** What one group's way of taking a class is called, and who it is for. */
const versionWords = z.strictObject({ name: text, whoFor: text });

/** The words every class page shares. */
export const classPageSchema = z.strictObject({
  pickYourClass: z.strictObject({
    heading: text,
    versions: z.strictObject({
      adults: versionWords,
      families: versionWords,
      kids: versionWords,
    }),
  }),
});

/** The words on the page shown for an unknown address. */
export const notFoundPageSchema = z.strictObject({
  title: text,
  heading: text,
  message: text,
});

/** A day on Tampa Bay, written like 2026-06-30. */
const calendarDate = z
  .string()
  .refine(isCalendarDate, "must be a date written like 2026-06-30");

/**
 * The notice at the top of every page. It must say when it ends, so an
 * out-of-date notice can never stay up. An empty file means no notice.
 */
export const noticeSchema = z
  .strictObject({
    text,
    showUntil: z
      .unknown()
      .refine((value) => value !== undefined, {
        error:
          "is missing. A notice needs the last day it shows, written like 2026-06-30, so it takes itself down after that day",
        abort: true,
      })
      .pipe(calendarDate),
  })
  .nullable();

/**
 * The name of other content, such as a subject's file name, checked against
 * the names that exist: an unknown one fails and lists the known ones, so a
 * typo can't point at nothing. `known` is null when the list itself has a
 * problem, which is reported with its own file; then any name passes.
 */
const reference = (known: readonly string[] | null, listedIn: string) =>
  text.refine((name) => known === null || known.includes(name), {
    error: ({ input }) =>
      `is "${String(input)}", which is not in ${listedIn}. It must be one of: ${known?.join(", ")}`,
  });

/** How many questions the home page shows at most. */
export const featuredQuestionLimit = 4;

/**
 * An answer, in plain text. A blank line starts a new paragraph, so the
 * answer is its paragraphs, each with its lines joined into one.
 */
const answer = text.transform((value) =>
  value
    .split(/\n[ \t]*\n/)
    .map((paragraph) => paragraph.trim().replace(/\s*\n\s*/g, " "))
    .filter((paragraph) => paragraph !== ""),
);

/** One question and its answer. */
const question = (subjects: readonly string[] | null) =>
  z.strictObject({
    question: text,
    answer,
    featured: z.boolean().default(false),
    class: reference(
      subjects,
      'the "subjects" list in content/classes.yaml',
    ).optional(),
  });

/** What the schemas need to know about other content to check references to it. */
export type QuestionsContext = {
  /** The subjects' names, from the classes list, or null if the list has a problem. */
  subjects: readonly string[] | null;
};

/**
 * The questions and answers, grouped by topic, and the words around them on
 * the questions page, the home page and each class page.
 */
export const questionsSchema = ({ subjects }: QuestionsContext) =>
  z
    .strictObject({
      title: text,
      onHome: z.strictObject({ heading: text }),
      onClassPage: z.strictObject({ heading: text }),
      allQuestionsLink: text,
      topics: z
        .array(
          z.strictObject({
            topic: text,
            questions: z
              .array(question(subjects))
              .min(1, "needs at least one question"),
          }),
        )
        .min(1, "needs at least one topic"),
    })
    .superRefine(({ topics }, context) => {
      const featured = topics
        .flatMap(({ questions }) => questions)
        .filter(({ featured }) => featured);
      if (featured.length > featuredQuestionLimit) {
        const over = featured.length - featuredQuestionLimit;
        context.addIssue({
          code: "custom",
          input: featured.length,
          message: `has ${featured.length} featured questions, but the home page shows at most ${featuredQuestionLimit}. Take "featured: true" off ${over} of them: ${featured.map(({ question }) => `"${question}"`).join(", ")}`,
        });
      }
    });

export type SiteSettings = z.infer<typeof siteSettingsSchema>;
export type NotFoundPage = z.infer<typeof notFoundPageSchema>;
export type Notice = NonNullable<z.infer<typeof noticeSchema>>;
export type HomePage = z.infer<ReturnType<typeof homePageSchema>>;
export type Photo = z.infer<ReturnType<typeof photo>>;
export type ClassesPage = z.infer<typeof classesPageSchema>;
export type ClassPage = z.infer<typeof classPageSchema>;
export type ClassVersion = z.infer<typeof classVersion>;
export type StartingPrice = NonNullable<ClassVersion["startingPrice"]>;
export type Subject = z.infer<ReturnType<typeof subjectSchema>> & {
  /** The subject's file name, and its web address under /classes. */
  slug: string;
};
export type Questions = z.infer<ReturnType<typeof questionsSchema>>;
export type Question = Questions["topics"][number]["questions"][number];
