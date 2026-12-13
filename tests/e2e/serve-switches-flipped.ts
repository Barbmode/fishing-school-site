// Builds the fixture site again with its site settings the other way round,
// and serves that build, so the browser tests can see the site both ways:
// email capture switched off, the site shown to search engines, no school's
// line, the home page's top photo, door photos and subjects' photos filled
// in, proof lines, the subjects in another order, a level's mark picture,
// and one fishing report, dated today, with its photo. The fixture content
// switches email capture on, hides the site from search, gives the school a
// line, leaves those photos to come, has no proof lines and no mark
// pictures, and has four fishing reports.
//
// Playwright starts this before the main build (see playwright.config.ts).
// It builds in the project's .next folder, then copies the build to a folder
// of its own, which the main build doesn't touch. (Next.js can't build in a
// copy of the project instead: its bundler won't follow a link to the
// project's node_modules.) It copies the fixture content before the main
// build writes the fixture report dated today, so it writes its own.
//
// Usage: CONTENT_DIR=<fixture content> node tests/e2e/serve-switches-flipped.ts <port>
import {
  cpSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { parseDocument } from "yaml";

import { schoolDate } from "../../src/content/dates.ts";
import { audiences } from "../../src/content/schemas.ts";
import { build, copyBuild, folderForThisRun, serve } from "./build-copies.ts";
import { freshReport, freshReportFile } from "./fresh-report.ts";
import { fixtureProofLines } from "./proof-lines.ts";
import {
  levelWithMark,
  reorderedSubjects,
} from "./switches-flipped-content.ts";

const [port] = process.argv.slice(2);
const fixtureContent = process.env.CONTENT_DIR;
if (!fixtureContent) throw new Error("CONTENT_DIR must be the fixture content");

const copy = folderForThisRun("switches-flipped");

// A copy of the fixture content, with both switches flipped and the school's
// line left out. The server reads it too, as the live site reads its content.
const content = path.join(copy, "content");
cpSync(path.resolve(fixtureContent), content, { recursive: true });
const settings = path.join(content, "site.yaml");
let flipped = readFileSync(settings, "utf8");
for (const [from, to] of [
  ["emailCapture: true", "emailCapture: false"],
  ["hideFromSearch: true", "hideFromSearch: false"],
  ["schoolLine: Fixture school line", ""],
]) {
  const before = flipped;
  flipped = flipped.replace(new RegExp(`^${from}$`, "m"), to);
  if (flipped === before) {
    throw new Error(`${settings} must say "${from}" to be changed`);
  }
}
writeFileSync(settings, flipped);

// The home page's top photo, door photos and subjects' photos, the fishing
// report's photo and a level's mark filled in with the photos in
// public/photos, whichever they are, so the tests depend on none of the
// site's own photos in particular. Each slot gets its own while there are
// enough, as on the site: a browser may show a slot a file it already has
// for another, whatever size that file is.
const photos = readdirSync(path.resolve("public/photos"))
  .filter((name) => /\.(jpe?g|png|webp|avif)$/i.test(name))
  .sort();
if (photos.length === 0) {
  throw new Error("public/photos must hold a photo for the tests to show");
}
let photosGiven = 0;
/** The next photo's address, such as /photos/boat.jpg. */
function nextPhoto() {
  return `/photos/${photos[photosGiven++ % photos.length]}`;
}

type Field = { path: (string | number)[]; value: unknown };

/**
 * Sets fields in a YAML file in the copy, keeping its comments. Where each
 * goes must already be in the file, so a field moved in the fixture content
 * fails here, rather than quietly changing nothing.
 */
function setInYaml(name: string, fields: Field[]) {
  const file = path.join(content, name);
  const yaml = parseDocument(readFileSync(file, "utf8"));
  for (const { path: at, value } of fields) {
    const place = at.length > 1 ? at.slice(0, -1) : at;
    if (!yaml.hasIn(place)) {
      throw new Error(`${file} must have ${place.join(".")} to set ${at.join(".")}`);
    }
    yaml.setIn(at, value);
  }
  writeFileSync(file, yaml.toString());
}

setInYaml(
  "home.yaml",
  [
    ["hero"],
    ...audiences.map((audience) => ["whosLearning", "doors", audience, "photo"]),
  ].map((slot) => ({ path: [...slot, "src"], value: nextPhoto() })),
);

// Each subject's photo, and the subjects in another order, so another leads
// "What we teach".
for (const subject of reorderedSubjects) {
  setInYaml(`subjects/${subject}.yaml`, [
    { path: ["photo", "src"], value: nextPhoto() },
  ]);
}
setInYaml("classes.yaml", [{ path: ["subjects"], value: reorderedSubjects }]);

// A mark picture for one level; the others keep their numbers.
setInYaml("levels.yaml", [
  { path: ["levels", levelWithMark - 1, "mark"], value: nextPhoto() },
]);

// One fishing report, dated the day the tests began (see
// tests/e2e/servers.ts), with its photo: none of the fixture's reports.
const reports = path.join(content, "fishing-reports");
for (const name of readdirSync(reports)) {
  if (!name.startsWith(".")) rmSync(path.join(reports, name));
}
const began = process.env.E2E_BEFORE_BUILD;
writeFileSync(
  path.join(reports, `${freshReport.slug}.md`),
  freshReportFile(schoolDate(began ? new Date(began) : new Date()), nextPhoto()),
);

// The proof lines filled in, where the fixture content has none.
setInYaml("proof-lines.yaml", [
  { path: ["proofLines"], value: fixtureProofLines },
]);

const env = { ...process.env, CONTENT_DIR: content };
build(env);
copyBuild(copy);
serve(copy, port, env);
