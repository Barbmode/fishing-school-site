// Content for the content module's tests: a folder of valid files that each
// test can change one thing in. Not the real site's content.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after } from "node:test";

import { createContent } from "./index.ts";

export const validSettings = `
schoolName: "[SCHOOL NAME]"
description: Fishing and boating classes on Tampa Bay.
area: Tampa Bay, Florida
phone: "(813) 555-0100"
email: "[EMAIL]"
signUpUrl: "https://signup.example.com/school"
merchandiseLine: Add a school cap when you sign up.
hideFromSearch: true
emailCapture: false
`;

export const validNotFound = `
title: Page not found
heading: We can't find that page
message: The link may be out of date.
`;

// The hero photo comes last, so a test can add a field to it by appending a line.
export const validHome = `
headline: Learn to fish and run a boat on Tampa Bay
supportingLine: Classes for adults, families and kids, taught by [SCHOOL NAME].
whosLearning:
  heading: Who's learning?
  doors:
    adults:
      title: Just me
      description: Classes for grown-ups learning on their own.
    families:
      title: My family
      description: Classes you take together.
    kids:
      title: My kid
      description: Camps where kids learn with other kids.
      ageRange: "[AGES]"
whatWeTeach:
  heading: What we teach
hero:
  description: Students casting from a dock at sunrise
  aspectRatio: "4:3"
`;

export const validClasses = `
subjects:
  - fishing
  - running-a-boat
  - gear
views:
  everyone:
    label: Everyone
    title: All our classes
  adults:
    label: Adults
    title: Classes for adults
  families:
    label: Families
    title: Classes for families
  kids:
    label: Kids
    title: Classes for kids
noClasses: There are no classes for this group yet.
`;

/** A notice file with no notice in it. */
export const noNotice = `
# No notice at the moment.
`;

/** A notice file with this notice in it. */
export function noticeFile(text: string, showUntil: string) {
  return `
text: ${text}
showUntil: ${showUntil}
`;
}

export const validClassPage = `
pickYourClass:
  heading: Pick your class
  versions:
    adults:
      name: Adult class
      whoFor: For adults learning on their own.
    families:
      name: Family day
      whoFor: For parents and kids learning together.
    kids:
      name: Kids' camp
      whoFor: For kids learning with other kids.
`;

/**
 * A subject file with one class version for each audience given. Each runs
 * 3 hours from $95, and signs up at its own address on the sign-up platform.
 */
export function subjectFile(name: string, audiences: string[]) {
  const slug = name.toLowerCase().replaceAll(" ", "-");
  return `
name: ${name}
summary: One line about ${name}.
photo:
  description: A photo of ${name}
  aspectRatio: "4:3"
versions:
${audiences
  .map(
    (audience) => `  - audience: ${audience}
    length: 3 hours
    startingPrice: 95
    signUpUrl: https://signup.example.com/${slug}/${audience}`,
  )
  .join("\n")}
`;
}

/**
 * Questions in two topics. The first and third are featured, and two are
 * about fishing. The second answer has two paragraphs.
 */
export const validQuestions = `
title: Questions
onHome:
  heading: Common questions
onClassPage:
  heading: Questions about this class
allQuestionsLink: See all questions
topics:
  - topic: Before you come
    questions:
      - question: Do I need a fishing license?
        answer: Not for the class.
        featured: true
        class: fishing
      - question: What should I bring?
        answer: |
          Sunscreen and water.

          We provide the rest.
  - topic: On the water
    questions:
      - question: What if it rains?
        answer: We move the class to another day.
        featured: true
      - question: Can I keep my catch?
        answer: Most of it goes back.
        class: fishing
`;

/** A complete, valid content folder. */
export const validFiles: Readonly<Record<string, string>> = {
  "content/site.yaml": validSettings,
  "content/home.yaml": validHome,
  "content/not-found.yaml": validNotFound,
  "content/classes.yaml": validClasses,
  "content/class-page.yaml": validClassPage,
  "content/notice.yaml": noNotice,
  "content/questions.yaml": validQuestions,
  "content/subjects/fishing.yaml": subjectFile("Fishing", [
    "adults",
    "families",
    "kids",
  ]),
  "content/subjects/running-a-boat.yaml": subjectFile("Running a boat", [
    "adults",
    "families",
  ]),
  "content/subjects/gear.yaml": subjectFile("Gear", ["adults"]),
};

/** The folders contentWith made, removed when the test file has run. */
const made: string[] = [];
after(() => {
  for (const root of made) rmSync(root, { recursive: true, force: true });
});

/**
 * Makes a content folder (and an empty public folder) holding the given
 * files. With `checkPhotos: false`, the content is read as the live server
 * reads it, without checking photo files.
 */
export function contentWith(
  files: Readonly<Record<string, string>>,
  { checkPhotos = true } = {},
) {
  const root = mkdtempSync(path.join(tmpdir(), "content-test-"));
  made.push(root);
  const dir = path.join(root, "content");
  const publicDir = path.join(root, "public");
  mkdirSync(dir);
  mkdirSync(publicDir);
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(root, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return createContent({ dir, publicDir: checkPhotos ? publicDir : null });
}
