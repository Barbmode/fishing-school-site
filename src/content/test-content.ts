// Content for the content module's tests: a folder of valid files that each
// test can change one thing in. Not the real site's content.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after } from "node:test";

import { createContent } from "./index.ts";

export const validSettings = `
schoolName: "[SCHOOL NAME]"
description: Classes in running a boat and fishing on Tampa Bay.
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
whosTeaching:
  heading: Who's teaching
  text: We are licensed captains who grew up fishing Tampa Bay.
  photo:
    description: An instructor showing a student a knot
    aspectRatio: "3:2"
  aboutLink: More about us
headline: Learn to run a boat and fish Tampa Bay
supportingLine: Classes for adults, families and kids, taught by [SCHOOL NAME].
whosLearning:
  heading: Who's learning?
  doors:
    adults:
      title: Just me
      description: Classes for grown-ups learning on their own.
      photo:
        description: A student reeling in a fish
        aspectRatio: "4:5"
    families:
      title: My family
      description: Classes you take together.
      photo:
        description: A family holding up their catch
        aspectRatio: "4:5"
    kids:
      title: My kid
      description: Camps where kids learn with other kids.
      ageRange: "[AGES]"
      photo:
        description: A kid holding a fishing rod
        aspectRatio: "4:5"
whatWeTeach:
  heading: What we teach
pickADate:
  heading: Pick a date
  text: See every class we have coming up, and sign up.
hero:
  description: Students casting from a dock at sunrise
  aspectRatio:
    phone: "4:3"
    desktop: "5:2"
`;

export const validClasses = `
subjects:
  - running-a-boat
  - fishing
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
whatYoullLearn:
  heading: What you'll learn
whatToBring:
  heading: What to bring
whatWeProvide:
  heading: What we provide
safetyAndWeather:
  heading: Safety and weather
whoTeaches:
  heading: Who teaches this class
  aboutLink:
    one: More about your instructor
    several: More about your instructors
takeNext:
  heading: What to take next
`;

/**
 * A subject file with one class version for each audience given. Each runs
 * 3 hours from $95, and signs up at its own address on the sign-up platform.
 * Its class is taught by the instructors given, by id; by default Sam, the
 * first instructor in validInstructors. It counts toward level 1 of
 * validLevels, and meets at the ramp in validLocations.
 */
export function subjectFile(
  name: string,
  audiences: string[],
  instructors: string[] = ["sam"],
) {
  const slug = name.toLowerCase().replaceAll(" ", "-");
  return `
name: ${name}
summary: One line about ${name}.
photo:
  description: A photo of ${name}
  aspectRatio: "4:3"
level: 1
location: ramp
instructors:
${instructors.map((id) => `  - ${id}`).join("\n")}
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

/** Two instructors, Sam and Alex, in that order. */
export const validInstructors = `
instructors:
  - id: sam
    name: Sam Rivera
    about: Licensed captain who has fished Tampa Bay for twenty years.
    photo:
      description: Sam at the helm
      aspectRatio: "1:1"
  - id: alex
    name: Alex Chen
    about: Teaches the kids' camps.
    photo:
      description: Alex on the dock
      aspectRatio: "1:1"
`;

export const validAbout = `
title: About us
story:
  - We started the school to share the bay.
  - Every class ends on the water.
instructors:
  heading:
    one: Your instructor
    several: Your instructors
safety:
  heading: Safety
  points:
    - Everyone wears a life jacket on the water.
    - We cancel when lightning is forecast.
`;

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

/** Three levels, numbered 1 to 3. */
export const validLevels = `
title: How levels work
intro: Classes build on each other.
classesLabel: Classes that count toward it
home:
  heading: Levels
  intro: Start at Level 1 and move up as you learn.
  link: How levels work
classPage:
  countsToward: Counts toward
  link: How levels work
levels:
  - number: 1
    name: Deckhand
    canDoAfter: Cast, tie a knot and land a fish.
  - number: 2
    name: First mate
    canDoAfter: Plan a trip and handle the boat at the dock.
  - number: 3
    name: Captain
    canDoAfter: Take a boat out on your own.
`;

/** Two places: the ramp, then the park. */
export const validLocations = `
title: Where we meet
intro: Classes meet at these places.
parkingLabel: Parking
mapLink: Open in maps
home:
  heading: Where we meet
  photo:
    description: A map of the places where classes meet
    aspectRatio: "3:2"
  link: Directions and parking
classPage:
  heading: Where it meets
  link: Directions and parking
locations:
  - id: ramp
    name: Picnic Island boat ramp
    address: 7409 Picnic Island Blvd, Tampa, FL 33616
    parking: Free parking beside the ramp.
  - id: park
    name: Fort De Soto Park
    address: 3500 Pinellas Bayway S, Tierra Verde, FL 33715
    parking: Pay at the gate.
`;

/** Two proof lines, in this order. */
export const validProofLines = `
proofLines:
  - We have taught on Tampa Bay since 2015.
  - Every instructor holds a captain's license.
`;

/** The fishing reports' words. The content folder has no reports in it until a test adds some. */
export const validFishingReportsWords = `
title: Fishing reports
intro: What we've seen on the water.
noReports: No fishing reports yet.
backLink: All fishing reports
home:
  heading: Fishing report
  link: All fishing reports
  showForDays: 45
`;

/** A fishing report file: its date, headline and photo, then its text. */
export function reportFile(date: string, headline: string, body: string) {
  return `---
date: ${date}
headline: ${headline}
photo:
  description: A photo for ${headline}
  aspectRatio: "4:3"
---
${body}`;
}

export const validContact = `
title: Contact us
intro: Ask us anything about our classes.
phone:
  heading: Text or call
email:
  heading: Email
`;

/** The email capture's words. The form is switched off in validSettings. */
export const validEmailCapture = `
heading: Hear about new dates
text: No date that works? We'll email you when new classes open.
label: Email address
privacyLine: We only use your email to tell you about new dates. Unsubscribe any time.
privacyLink: Our privacy policy
confirmation: Thanks. We'll email you when new dates open.
failure: Sorry, that didn't work. Please try again.
`;

/** The policies page's words. */
export const validPoliciesWords = `
title: Waiver and policies
intro: What you agree to when you sign up.
`;

/** A policy file: its title, then its text. */
export function policyFile(title: string, body: string) {
  return `---
title: ${title}
---
${body}`;
}

/** A complete, valid content folder. */
export const validFiles: Readonly<Record<string, string>> = {
  "content/site.yaml": validSettings,
  "content/home.yaml": validHome,
  "content/not-found.yaml": validNotFound,
  "content/classes.yaml": validClasses,
  "content/class-page.yaml": validClassPage,
  "content/notice.yaml": noNotice,
  "content/instructors.yaml": validInstructors,
  "content/about.yaml": validAbout,
  "content/proof-lines.yaml": validProofLines,
  "content/questions.yaml": validQuestions,
  "content/levels.yaml": validLevels,
  "content/locations.yaml": validLocations,
  "content/fishing-reports.yaml": validFishingReportsWords,
  "content/contact.yaml": validContact,
  "content/email-capture.yaml": validEmailCapture,
  "content/policies.yaml": validPoliciesWords,
  "content/policies/waiver.md": policyFile(
    "Waiver",
    "You take part at your own risk.\n",
  ),
  "content/policies/privacy.md": policyFile(
    "Privacy",
    "We keep your details private.\n",
  ),
  "content/policies/photo-consent.md": policyFile(
    "Photo consent",
    "We ask before we share a photo of you.\n",
  ),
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
