// Builds the fixture site again with its site settings the other way round,
// and serves that build, so the browser tests can see the site both ways:
// email capture switched off, the site shown to search engines, and no
// school's line. The fixture content switches email capture on, hides the
// site from search and gives the school a line.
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
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { build, copyBuild, folderForThisRun, serve } from "./build-copies.ts";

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

const env = { ...process.env, CONTENT_DIR: content };
build(env);
copyBuild(copy);
serve(copy, port, env);
