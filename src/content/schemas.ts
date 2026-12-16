import { z } from "zod";

import { isCalendarDate } from "./dates.ts";
import { isPlaceholder } from "./placeholders.ts";

/**
 * The shape of every content file. Messages here are written for the owner,
 * who reads them when a preview build fails.
 */

const text = z.string().trim().min(1, "is empty");

/**
 * Text that can be left out, or left empty, for none: with nothing after
 * its colon, or with nothing but spaces between its quotes.
 */
/** A field that is optional, and has no value when it is left empty. */
function emptyMeansNone<Schema extends z.ZodType>(schema: Schema) {
  return z.preprocess(
    (value) =>
      value === null || (typeof value === "string" && value.trim() === "")
        ? undefined
        : value,
    schema.optional(),
  );
}

const optionalText = emptyMeansNone(text);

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

/**
 * A photo slot's shape on each screen size, such as wide and short on
 * desktop and taller on a phone. Written as one shape, like every other slot,
 * it says how to write two.
 */
const phoneAndDesktopShapes = z.preprocess(
  (value, context) => {
    if (typeof value === "string") {
      context.addIssue({
        code: "custom",
        input: value,
        message:
          'must give a shape for a phone and one for desktop, each on its own line under it, such as phone: "4:3" and desktop: "5:2"',
      });
    }
    return value;
  },
  z.strictObject({ phone: aspectRatio, desktop: aspectRatio }),
);

/**
 * A picture file in the public/photos folder, by its address, such as
 * `/photos/hero.jpg`: a photo, or another picture such as a level's mark.
 */
const pictureFile = (
  { photoExists }: SchemaContext,
  { what, example }: { what: string; example: string },
) =>
  z
    .string()
    .regex(
      /^\/photos\/[\w-]+(\/[\w-]+)*\.(jpe?g|png|webp|avif)$/i,
      `must be a ${what} in the public/photos folder, written like "${example}"`,
    )
    .refine(photoExists, {
      error: (issue) =>
        `points at ${String(issue.input)}, but there is no such file in the public folder`,
    });

/** A photo slot. With no `src` yet, the page shows a labelled panel instead. */
const photo = (context: SchemaContext) =>
  z.strictObject({
    description: text,
    aspectRatio,
    src: pictureFile(context, {
      what: "photo",
      example: "/photos/hero.jpg",
    }).optional(),
  });

/** A photo slot with one shape for a phone and another for desktop. */
const photoWithTwoShapes = (context: SchemaContext) =>
  photo(context).extend({ aspectRatio: phoneAndDesktopShapes });

/**
 * How a class's file names an instructor: their id in content/instructors.yaml,
 * such as "lead-instructor". It never shows on the site.
 */
const instructorId = z
  .string()
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    'must be written in small letters, numbers and hyphens, like "lead-instructor"',
  );

/**
 * Words that change with how many instructors there are: `one` while there
 * is one, `several` once there are more, so nothing needs rewriting when
 * someone joins. The site picks one with `forHowMany`.
 */
const oneOrSeveral = z.strictObject({ one: text, several: text });

/** Flags each value in a list that is already earlier in it, saying what to do instead. */
function flagRepeats(
  values: readonly string[],
  context: z.RefinementCtx,
  pathAt: (index: number) => (string | number)[],
  instead: string,
) {
  values.forEach((value, index) => {
    if (values.indexOf(value) < index) {
      context.addIssue({
        code: "custom",
        path: pathAt(index),
        input: value,
        message: `repeats "${value}"; ${instead}`,
      });
    }
  });
}

export const siteSettingsSchema = z.strictObject({
  schoolName: text,
  /**
   * The school's line, a few words that go with its name, shown beside it
   * in the footer. Left out, or left empty, the name shows alone.
   */
  schoolLine: optionalText,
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
const door = (context: SchemaContext) =>
  z.strictObject({ title: text, description: text, photo: photo(context) });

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
        adults: door(context),
        families: door(context),
        kids: z.strictObject({ ...door(context).shape, ageRange }),
      }),
    }),
    whatWeTeach: z.strictObject({ heading: text }),
    /** Near the end of the page: one line, then the "See all dates" button. */
    pickADate: z.strictObject({ heading: text, text }),
    /** The wide photo at the top of the page. */
    hero: photoWithTwoShapes(context),
    whosTeaching: z.strictObject({
      heading: text,
      text,
      photo: photo(context),
      aboutLink: text,
    }),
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

/**
 * A list of short lines, such as what to bring. Left out, or left with no
 * lines in it, the list is empty and the page leaves its section out.
 */
const lines = z.preprocess((value) => value ?? [], z.array(text));

/**
 * A reference to something not decided yet, written as a placeholder such as
 * [LEVEL]. The page shows the placeholder, highlighted, in its place.
 */
export type Undecided = { placeholder: string };

/**
 * How a subject names the level its class counts toward: the level's number
 * in content/levels.yaml, or a placeholder such as [LEVEL] until it is
 * decided. Whether that level exists is checked against the levels.
 */
const levelReference = z.unknown().transform((value, context) => {
  const bracketed = bracketedNumber(value);
  if (bracketed !== undefined) {
    // Suggest the number they wrote, unless no level could have it, such as
    // 0. Whether a level has it is checked once the brackets are gone.
    const suggestion =
      Number.isInteger(bracketed) && bracketed > 0 ? bracketed : 1;
    context.addIssue({
      code: "custom",
      input: value,
      message: `has the number in brackets or a list. Write the number alone, such as ${suggestion}`,
    });
    return z.NEVER;
  }
  if (Array.isArray(value) && value.length > 0) {
    context.addIssue({
      code: "custom",
      input: value,
      message:
        'must be one level number, such as 1, or a placeholder such as [LEVEL], not a list (square brackets, or lines starting "- ", make a list)',
    });
    return z.NEVER;
  }
  if (typeof value === "string" && isPlaceholder(value.trim())) {
    return { placeholder: value.trim() } satisfies Undecided;
  }
  const number = writtenNumber(value);
  if (number !== undefined && Number.isInteger(number) && number > 0) {
    return { number };
  }
  context.addIssue({
    code: "custom",
    input: value,
    message:
      value === undefined
        ? "is missing. Give the number of the level this class counts toward in content/levels.yaml, such as 1, or a placeholder such as [LEVEL]"
        : value === null ||
            (typeof value === "string" && value.trim() === "") ||
            (Array.isArray(value) && value.length === 0)
          ? "is empty"
          : "must be the number of a level in content/levels.yaml, such as 1, or a placeholder such as [LEVEL]",
  });
  return z.NEVER;
});

/**
 * A number written as YAML reads one without quotes, such as 2, 2.0 or 2.,
 * so that putting it in quotes, such as "2", reads the same.
 */
const yamlNumber = /^[-+]?(\.\d+|\d+(\.\d*)?)([eE][-+]?\d+)?$/;

function writtenNumber(value: unknown) {
  const number =
    typeof value === "string" && yamlNumber.test(value.trim())
      ? Number(value.trim())
      : value;
  return typeof number === "number" && Number.isFinite(number)
    ? number
    : undefined;
}

/**
 * The number in a level written in brackets, such as "[2]", or as a list.
 * Without quotes, YAML reads [2] as a list holding 2, and so it does a line
 * "- 2" under the field. Either way the class would count toward no level.
 */
function bracketedNumber(value: unknown) {
  if (Array.isArray(value)) {
    return value.length === 1 ? writtenNumber(value[0]) : undefined;
  }
  const inside =
    typeof value === "string" ? /^\[(.*)\]$/.exec(value.trim()) : null;
  return inside ? writtenNumber(inside[1]) : undefined;
}

/**
 * How a place is named in other files: its id in content/locations.yaml,
 * such as "picnic-island". It never shows on the site.
 */
const placeIdPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const placeId = z
  .string()
  .regex(
    placeIdPattern,
    'must be written in small letters, numbers and hyphens, like "picnic-island"',
  );

/**
 * How a subject names where its class meets: the place's id in
 * content/locations.yaml, or a placeholder such as [LOCATION] until it is
 * decided. Whether that place exists is checked against the places.
 */
const locationReference = z.unknown().transform((value, context) => {
  const written = typeof value === "string" ? value.trim() : value;
  if (typeof written === "string" && isPlaceholder(written)) {
    return { placeholder: written } satisfies Undecided;
  }
  if (typeof written === "string" && placeIdPattern.test(written)) {
    return { id: written };
  }
  context.addIssue({
    code: "custom",
    input: value,
    message:
      value === undefined
        ? 'is missing. Give the id of the place this class meets in content/locations.yaml, such as "picnic-island", or a placeholder such as [LOCATION]'
        : value === null || written === ""
          ? "is empty"
          : 'must be the id of a place in content/locations.yaml, such as "picnic-island", or a placeholder such as [LOCATION]',
  });
  return z.NEVER;
});

/** A subject the school teaches, with the ways to take its class. Its file name is its slug. */
export const subjectSchema = (context: SchemaContext) =>
  z.strictObject({
    name: text,
    summary: text,
    photo: photo(context),
    level: levelReference,
    location: locationReference,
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
    whatYoullLearn: lines,
    whatToBring: lines,
    whatWeProvide: lines,
    safetyAndWeather: lines,
    instructors: z
      .array(instructorId)
      .min(
        1,
        "needs at least one instructor, by their id in content/instructors.yaml",
      )
      .superRefine((ids, context) =>
        flagRepeats(ids, context, (index) => [index], "list each instructor once"),
      ),
    /**
     * The subject to suggest taking next, by its name in the subjects list.
     * Left out, or left empty, there is no suggestion.
     */
    takeNext: optionalText,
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
  whatYoullLearn: z.strictObject({ heading: text }),
  whatToBring: z.strictObject({ heading: text }),
  whatWeProvide: z.strictObject({ heading: text }),
  safetyAndWeather: z.strictObject({ heading: text }),
  whoTeaches: z.strictObject({
    heading: text,
    aboutLink: oneOrSeveral,
  }),
  takeNext: z.strictObject({ heading: text }),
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
      // A date written with no hyphens, such as 20260630, reads as a number.
      // As text, it gets the message about how to write a date.
      .transform((value) => (typeof value === "number" ? String(value) : value))
      .pipe(calendarDate),
  })
  .nullable();

/** Someone who teaches at the school. */
const instructor = (context: SchemaContext) =>
  z.strictObject({
    id: instructorId,
    name: text,
    about: text,
    photo: photo(context),
  });

/** Everyone who teaches at the school, in the order About us shows them. */
export const instructorsSchema = (context: SchemaContext) =>
  z.strictObject({
    instructors: z
      .array(instructor(context))
      .min(1, "needs at least one instructor")
      .superRefine((instructors, context) =>
        flagRepeats(
          instructors.map(({ id }) => id),
          context,
          (index) => [index, "id"],
          "give each instructor their own id",
        ),
      ),
  });

/** The About us page: the school's story, its instructors and its safety summary. */
export const aboutPageSchema = z.strictObject({
  title: text,
  story: z.array(text).min(1, "needs at least one paragraph"),
  instructors: z.strictObject({ heading: oneOrSeveral }),
  safety: z.strictObject({
    heading: text,
    points: z.array(text).min(1, "needs at least one point"),
  }),
});

/**
 * Proof lines: short, plain sentences a parent can check, such as years
 * teaching on Tampa Bay or a captain's license, shown under "Who's teaching"
 * on the home page and under the story on About us. With none, nothing shows
 * for them.
 */
export const proofLinesSchema = z.strictObject({ proofLines: lines });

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
/**
 * One level: its number, its name, what a student can do after it, how a
 * student earns it, and the picture of its mark, if it has one. Without one, the page draws its
 * number in a circle. Left empty, it has none.
 */
const level = (context: SchemaContext) =>
  z.strictObject({
    number: z
      .number()
      .refine(Number.isInteger, "must be a whole number, such as 1"),
    name: text,
    canDoAfter: text,
    howToEarn: text,
    mark: emptyMeansNone(
      pictureFile(context, {
        what: "picture",
        example: "/photos/marks/level-1.png",
      }),
    ),
  });

/**
 * The levels, in order, and the words that go with them on the home page,
 * the levels page and each class page.
 */
export const levelsSchema = (context: SchemaContext) =>
  z.strictObject({
    title: text,
    intro: text,
    classesLabel: text,
    howToEarnLabel: text,
    home: z.strictObject({ heading: text, intro: text, link: text }),
    classPage: z.strictObject({ countsToward: text, link: text }),
    levels: z
      .array(level(context))
      .min(1, "needs at least one level")
      .superRefine((levels, issues) => {
        // Numbered 1, 2, 3 in order, so the order on the page and the numbers agree.
        levels.forEach(({ number }, index) => {
          if (Number.isInteger(number) && number !== index + 1) {
            issues.addIssue({
              code: "custom",
              path: [index, "number"],
              input: number,
              message: `is ${number}, but the levels are numbered in order from 1, so this one must be ${index + 1}`,
            });
          }
        });
      }),
  });

/** A place where classes meet. */
const location = z.strictObject({
  id: placeId,
  name: text,
  address: text,
  parking: text,
});

/**
 * The places where classes meet, in the order the Where we meet page shows
 * them, and the words that go with them on that page and each class page.
 */
export const locationsSchema = z.strictObject({
  title: text,
  intro: text,
  parkingLabel: text,
  mapLink: text,
  classPage: z.strictObject({ heading: text, link: text }),
  locations: z
    .array(location)
    .min(1, "needs at least one place")
    .superRefine((locations, context) =>
      flagRepeats(
        locations.map(({ id }) => id),
        context,
        (index) => [index, "id"],
        "give each place its own id",
      ),
    ),
});

/**
 * The name of a fishing report's file, which is also its web address:
 * `redfish-on-the-flats.md` is `/fishing-reports/redfish-on-the-flats`.
 */
export const fishingReportSlugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * A fishing report's front matter: the day it was written, its headline and
 * its photo. Its text is the rest of the file, in Markdown.
 */
export const fishingReportSchema = (context: SchemaContext) =>
  z.strictObject({
    date: z
      .unknown()
      .refine((value) => value !== undefined, {
        error:
          "is missing. Give the day the report was written, like 2026-06-30, so the newest report comes first",
        abort: true,
      })
      .pipe(calendarDate),
    headline: text,
    photo: photo(context),
  });

/**
 * The words on the fishing reports page, each report's page and the home
 * page, and how long the newest report shows on the home page.
 */
export const fishingReportsPageSchema = z.strictObject({
  title: text,
  intro: text,
  noReports: text,
  backLink: text,
  home: z.strictObject({
    heading: text,
    link: text,
    showForDays: z
      .number()
      .refine(
        (days) => Number.isInteger(days) && days >= 0,
        "must be a whole number of days, such as 45",
      ),
  }),
});

/**
 * The contact page's words. The phone number and email address themselves
 * are site settings, so the footer shows the same ones.
 */
export const contactPageSchema = z.strictObject({
  title: text,
  intro: text,
  phone: z.strictObject({ heading: text }),
  email: z.strictObject({ heading: text }),
});

/**
 * The words of the "Email me new dates" form, which sits beside "Pick a date"
 * on the home page while the emailCapture site setting switches it on. They
 * are checked while it is off too, so switching it on can't break the site.
 */
export const emailCaptureSchema = z.strictObject({
  heading: text,
  text,
  label: text,
  /** How the email address is used and how to unsubscribe. */
  privacyLine: text,
  /** The words of the link to the privacy policy. */
  privacyLink: text,
  /** What the form says once the address is sent. */
  confirmation: text,
  /** What the form says when the address couldn't be sent. */
  failure: text,
});

/** The policies page's words. The policies themselves are in content/policies. */
export const policiesPageSchema = z.strictObject({ title: text, intro: text });

/** A policy's front matter: its title. Its text is the rest of the file, in Markdown. */
export const policySchema = z.strictObject({ title: text });

export type SiteSettings = z.infer<typeof siteSettingsSchema>;
export type NotFoundPage = z.infer<typeof notFoundPageSchema>;
export type Notice = NonNullable<z.infer<typeof noticeSchema>>;
export type HomePage = z.infer<ReturnType<typeof homePageSchema>>;
export type Photo = z.infer<ReturnType<typeof photo>>;
export type PhotoWithTwoShapes = z.infer<ReturnType<typeof photoWithTwoShapes>>;
export type ClassesPage = z.infer<typeof classesPageSchema>;
export type ClassPage = z.infer<typeof classPageSchema>;
export type ClassVersion = z.infer<typeof classVersion>;
export type StartingPrice = NonNullable<ClassVersion["startingPrice"]>;
/** Another subject, as a class page names it: its name and one line, linking to its page. */
export type SubjectLink = Pick<Subject, "slug" | "name" | "summary">;
export type Subject = Omit<
  z.infer<ReturnType<typeof subjectSchema>>,
  "instructors" | "takeNext" | "level" | "location"
> & {
  /** The subject's file name, and its web address under /classes. */
  slug: string;
  /** Who teaches the class, in the order its file lists them. */
  instructors: Instructor[];
  /** The subject a class page suggests taking next, if it suggests one. */
  takeNext?: SubjectLink;
  /** The level the class counts toward, or a placeholder until it is decided. */
  level: Level | Undecided;
  /** Where the class meets, or a placeholder until it is decided. */
  location: Location | Undecided;
};
export type Level = z.infer<ReturnType<typeof level>>;
/** The words that go with the levels, without the levels themselves. */
export type LevelsPage = Omit<
  z.infer<ReturnType<typeof levelsSchema>>,
  "levels"
>;
export type Location = z.infer<typeof location>;
/** The words that go with the places, without the places themselves. */
export type LocationsPage = Omit<z.infer<typeof locationsSchema>, "locations">;
export type FishingReportsPage = z.infer<typeof fishingReportsPageSchema>;
export type ContactPage = z.infer<typeof contactPageSchema>;
export type EmailCapture = z.infer<typeof emailCaptureSchema>;
export type PoliciesPage = z.infer<typeof policiesPageSchema>;
export type OneOrSeveral = z.infer<typeof oneOrSeveral>;
export type Instructor = z.infer<ReturnType<typeof instructor>>;
export type AboutPage = z.infer<typeof aboutPageSchema>;
export type Questions = z.infer<ReturnType<typeof questionsSchema>>;
export type Question = Questions["topics"][number]["questions"][number];
