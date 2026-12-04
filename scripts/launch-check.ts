// The launch check: fails while the content has problems or any placeholder
// is left, and says what to fix, so an undecided fact can't go live. It is
// not part of `npm run build`, so previews still build with placeholders.
import {
  ContentError,
  contentOptionsFrom,
  createContent,
} from "../src/content/index.ts";

try {
  const { ready, message } = createContent(
    contentOptionsFrom(process.env),
  ).launchCheck();
  if (ready) {
    console.log(message);
  } else {
    console.error(message);
    process.exitCode = 1;
  }
} catch (error) {
  if (!(error instanceof ContentError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
