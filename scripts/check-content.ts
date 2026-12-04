// Checks every content file and lists anything missing or wrong.
// Runs as part of `npm run build`, so a preview with broken content fails
// with a plain message instead of publishing a broken page.
import {
  ContentError,
  contentOptionsFrom,
  createContent,
} from "../src/content/index.ts";

const options = contentOptionsFrom(process.env);

try {
  createContent(options).validate();
  console.log(`Content is valid (${options.dir}).`);
} catch (error) {
  if (!(error instanceof ContentError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
