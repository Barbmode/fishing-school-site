// The launch check: fails while any placeholder is left in the content, and
// lists them, so an undecided fact can't go live. It is not part of
// `npm run build`, so previews still build with placeholders in place.
import {
  contentOptionsFrom,
  createContent,
  launchCheck,
} from "../src/content/index.ts";

const { ready, message } = launchCheck(
  createContent(contentOptionsFrom(process.env)).placeholders(),
);

if (ready) {
  console.log(message);
} else {
  console.error(message);
  process.exitCode = 1;
}
