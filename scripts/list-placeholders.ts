// Lists every placeholder still in the content, with its file and field, and
// how many there are: the facts the owner still has to give.
import {
  contentOptionsFrom,
  createContent,
  placeholderList,
} from "../src/content/index.ts";

console.log(placeholderList(createContent(contentOptionsFrom(process.env)).placeholders()));
