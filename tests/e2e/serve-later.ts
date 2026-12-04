// Serves a copy of the browser tests' build with the server's clock set to
// FAKE_NOW, to show the site on a later day without building it again.
// Playwright starts this once the main build is serving (see
// playwright.config.ts). The copy keeps this server's rebuilt pages away from
// the main server, which shares nothing with it.
//
// Usage: FAKE_NOW=<ISO date and time> node tests/e2e/serve-later.ts <port>
import { spawn } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const [port] = process.argv.slice(2);
const project = path.resolve(".");

// A new folder for each run, so two runs never share a copy, removed again
// when this process ends. Playwright stops it with a signal it can handle
// (gracefulShutdown in playwright.config.ts), so that happens.
const copy = mkdtempSync(path.join(tmpdir(), "fishing-school-site-later-"));
process.on("exit", () => rmSync(copy, { recursive: true, force: true }));

cpSync(path.join(project, ".next"), path.join(copy, ".next"), {
  recursive: true,
  // The build cache isn't needed to serve the site.
  filter: (file) => !file.startsWith(path.join(project, ".next", "cache")),
});
cpSync(
  path.join(project, "next.config.ts"),
  path.join(copy, "next.config.ts"),
);
symlinkSync(
  path.join(project, "node_modules"),
  path.join(copy, "node_modules"),
  "dir",
);

const fakeClock = path.join(import.meta.dirname, "fake-clock.ts");
// Added to any Node.js options already set, quoted in case the path has a space.
const nodeOptions = [
  process.env.NODE_OPTIONS,
  `--import ${JSON.stringify(fakeClock)}`,
]
  .filter(Boolean)
  .join(" ");
const server = spawn(
  process.execPath,
  [
    path.join(project, "node_modules/next/dist/bin/next"),
    "start",
    copy,
    "--port",
    port,
  ],
  {
    stdio: "inherit",
    env: { ...process.env, NODE_OPTIONS: nodeOptions },
  },
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => server.kill(signal));
}
server.on("exit", (code) => process.exit(code ?? 1));
