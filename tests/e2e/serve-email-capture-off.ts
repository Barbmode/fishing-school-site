// Builds the fixture site again with email capture switched off, and serves
// that build, so the browser tests can see the home page both ways. The
// fixture content switches it on.
//
// Playwright starts this before the main build (see playwright.config.ts).
// It builds in the project's .next folder, then copies the build to a folder
// of its own, which the main build doesn't touch. (Next.js can't build in a
// copy of the project instead: its bundler won't follow a link to the
// project's node_modules.)
//
// Usage: CONTENT_DIR=<fixture content> node tests/e2e/serve-email-capture-off.ts <port>
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { build, copyBuild, folderForThisRun, serve } from "./build-copies.ts";

const [port] = process.argv.slice(2);
const fixtureContent = process.env.CONTENT_DIR;
if (!fixtureContent) throw new Error("CONTENT_DIR must be the fixture content");

const copy = folderForThisRun("email-capture-off");

// A copy of the fixture content, with email capture switched off. The
// server reads it too, as the live site reads its content.
const content = path.join(copy, "content");
cpSync(path.resolve(fixtureContent), content, { recursive: true });
const settings = path.join(content, "site.yaml");
const switchedOn = readFileSync(settings, "utf8");
const switchedOff = switchedOn.replace(
  /^emailCapture: true$/m,
  "emailCapture: false",
);
if (switchedOff === switchedOn) {
  throw new Error(`${settings} must say "emailCapture: true" to be switched off`);
}
writeFileSync(settings, switchedOff);

const env = { ...process.env, CONTENT_DIR: content };
build(env);
copyBuild(copy);
serve(copy, port, env);
