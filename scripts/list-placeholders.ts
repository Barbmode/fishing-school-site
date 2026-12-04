// Lists every placeholder still in the content, with its file and field, and
// how many there are: the facts the owner still has to give.
import {
  ContentError,
  contentOptionsFrom,
  createContent,
  placeholderList,
} from "../src/content/index.ts";

try {
  const content = createContent(contentOptionsFrom(process.env));
  console.log(placeholderList(content.placeholders()));
} catch (error) {
  if (!(error instanceof ContentError)) throw error;
  console.error(error.message);
  process.exitCode = 1;
}
