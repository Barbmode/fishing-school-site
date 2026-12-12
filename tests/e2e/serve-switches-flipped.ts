// Builds the fixture site again with its site settings the other way round,
// and serves that build, so the browser tests can see the site both ways:
// email capture switched off, the site shown to search engines, no school's
// line, the home page's top photo and door photos filled in, and proof lines.
// The fixture content switches email capture on, hides the site from search,
// gives the school a line, leaves those photos to come and has no proof
// lines.
//
// Playwright starts this before the main build (see playwright.config.ts).
// It builds in the project's .next folder, then copies the build to a folder
// of its own, which the main build doesn't touch. (Next.js can't build in a
// copy of the project instead: its bundler won't follow a link to the
// project's node_modules.) It copies the fixture content before the main
// build writes the fixture report dated today, so this build may not have
// that report, or may have one dated the day of an earlier run.
//
// Usage: CONTENT_DIR=<fixture content> node tests/e2e/serve-switches-flipped.ts <port>
import { cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseDocument } from "yaml";

import { audiences } from "../../src/content/schemas.ts";
import { build, copyBuild, folderForThisRun, serve } from "./build-copies.ts";
import { fixtureProofLines } from "./proof-lines.ts";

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

// The home page's top photo and door photos filled in with the photos in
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
const homeFile = path.join(content, "home.yaml");
const home = parseDocument(readFileSync(homeFile, "utf8"));
const slots = [
  ["hero"],
  ...audiences.map((audience) => ["whosLearning", "doors", audience, "photo"]),
];
slots.forEach((slot, index) => {
  if (!home.hasIn(slot)) {
    throw new Error(`${homeFile} must have ${slot.join(".")} to fill in its photo`);
  }
  home.setIn([...slot, "src"], `/photos/${photos[index % photos.length]}`);
});
writeFileSync(homeFile, home.toString());

// The proof lines filled in, where the fixture content has none.
const proofLinesFile = path.join(content, "proof-lines.yaml");
const proofLines = parseDocument(readFileSync(proofLinesFile, "utf8"));
if (!proofLines.has("proofLines")) {
  throw new Error(`${proofLinesFile} must have proofLines to fill them in`);
}
proofLines.set("proofLines", fixtureProofLines);
writeFileSync(proofLinesFile, proofLines.toString());

const env = { ...process.env, CONTENT_DIR: content };
build(env);
copyBuild(copy);
serve(copy, port, env);
