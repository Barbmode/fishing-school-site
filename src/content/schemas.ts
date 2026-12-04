import { z } from "zod";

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

const aspectRatio = z
  .string({ error: "must be written like \"4:3\", in quotes" })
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
  phone: text,
  email: emailOrPlaceholder,
  signUpUrl: urlOrPlaceholder,
  hideFromSearch: z.boolean({ error: "must be true or false" }),
  emailCapture: z.boolean({ error: "must be true or false" }),
});

export const homePageSchema = (context: SchemaContext) =>
  z.strictObject({
    headline: text,
    supportingLine: text,
    hero: photo(context),
  });

export type SiteSettings = z.infer<typeof siteSettingsSchema>;
export type HomePage = z.infer<ReturnType<typeof homePageSchema>>;
export type Photo = z.infer<ReturnType<typeof photo>>;
