// Serves a copy of the browser tests' build with the server's clock set to
// FAKE_NOW, to show the site on a later day without building it again.
// Playwright starts this once the main build is serving (see
// playwright.config.ts).
//
// Usage: FAKE_NOW=<ISO date and time> node tests/e2e/serve-later.ts <port>
import path from "node:path";

import { copyBuild, folderForThisRun, serve } from "./build-copies.ts";

const [port] = process.argv.slice(2);

const copy = folderForThisRun("later");
copyBuild(copy);

const fakeClock = path.join(import.meta.dirname, "fake-clock.ts");
// Added to any Node.js options already set, quoted in case the path has a space.
const nodeOptions = [
  process.env.NODE_OPTIONS,
  `--import ${JSON.stringify(fakeClock)}`,
]
  .filter(Boolean)
  .join(" ");

serve(copy, port, { ...process.env, NODE_OPTIONS: nodeOptions });
