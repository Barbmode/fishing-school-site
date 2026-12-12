// Serving a copy of the project's build from a folder of its own, for the
// browser tests' extra servers (see playwright.config.ts). A copy keeps what
// one server builds again on its own away from the others, which share
// nothing with it.
import { spawn, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const project = path.resolve(".");
const next = path.join(project, "node_modules/next/dist/bin/next");

/**
 * A new folder for each run, so two runs never share one, removed again when
 * this process ends. Playwright stops the process with a signal it can
 * handle (gracefulShutdown in playwright.config.ts), so that happens.
 */
export function folderForThisRun(name: string) {
  const folder = mkdtempSync(path.join(tmpdir(), `fishing-school-site-${name}-`));
  process.on("exit", () => rmSync(folder, { recursive: true, force: true }));
  return folder;
}

/** Builds the site in the project folder, as `next build` does, or ends this process if the build fails. */
export function build(env: NodeJS.ProcessEnv) {
  const { status } = spawnSync(process.execPath, [next, "build"], {
    stdio: "inherit",
    env,
  });
  if (status !== 0) process.exit(status ?? 1);
}

/** Copies the project's build into `folder`, with what `next start` needs to serve it from there. */
export function copyBuild(folder: string) {
  cpSync(path.join(project, ".next"), path.join(folder, ".next"), {
    recursive: true,
    // The build cache isn't needed to serve the site.
    filter: (file) => !file.startsWith(path.join(project, ".next", "cache")),
  });
  cpSync(
    path.join(project, "next.config.ts"),
    path.join(folder, "next.config.ts"),
  );
  symlinkSync(
    path.join(project, "node_modules"),
    path.join(folder, "node_modules"),
    "dir",
  );
  // The photos, which `next start` serves from the folder it is given.
  symlinkSync(path.join(project, "public"), path.join(folder, "public"), "dir");
}

/**
 * Serves the build copied into `folder` until this process is stopped, and
 * ends this process if the server stops.
 */
export function serve(folder: string, port: string, env: NodeJS.ProcessEnv) {
  const server = spawn(
    process.execPath,
    [next, "start", folder, "--port", port],
    { stdio: "inherit", env },
  );
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, () => server.kill(signal));
  }
  server.on("exit", (code) => process.exit(code ?? 1));
}
