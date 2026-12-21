# Fishing school site

Website for Tampa Bay Fishing School, which teaches adults, families and kids
to run a boat and fish Tampa Bay. Its domain and brand are not chosen yet, and
facts not decided yet are placeholders for now.

Class sign-up, payments and waivers do not live here. They run on a separate
sign-up platform, and this site links out to it.

## Why this repo is worth a look

The site is built so that an owner who isn't technical can keep it current by
asking an AI assistant, without being able to break it.

- **Content is data, not code.** Every word and photo lives in 23 YAML and
  Markdown files under `content/`. Pages never read them directly: a typed
  content module (`src/content`) checks each file against a Zod schema, and
  a build with broken content fails with a plain message instead of
  publishing a broken page.
- **The assistant has written rules.** `docs/agents/owner-assistant.md` says
  what it may change (content and photos), what it must refuse (layout,
  sign-up links, legal wording, launch switches) and the plain-words reason
  to give the owner for each refusal.
- **Unknown facts stay visibly unknown.** Anything the owner hasn't confirmed
  is a placeholder such as `[PRICE]`. `npm run content:placeholders` lists
  them, and `npm run launch:check` fails until none are left.
- **Tested like a product.** 15 test files cover the content module and the
  deploy logic. 15 browser specs run the built site at a phone and a desktop
  size with an automated accessibility scan, including a second server with
  its clock set forward to check content that depends on the date.
- **Every change ships through a pull request** with a deploy preview. Specs
  and tickets live in GitHub Issues.

The site is still under construction: the brand, the domain and several facts
are placeholders, and production deploys are switched off until handover.

Built by Rusty Clark of Cigar City Consulting, with Claude as the coding
agent.

## Stack

- Next.js 16 (App Router), TypeScript, Tailwind CSS 4
- Hosted on Netlify

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # lint, type check and content check, then build
npm test           # content module tests
npm run test:e2e   # browser tests against a build of the fixture content
```

`npm run check` runs the lint, type and content checks on their own, and
`npm run content:check` checks just the content.

```bash
npm run content:placeholders   # list every placeholder left in the content
npm run launch:check           # fails while any placeholder is left
```

## How content works

Every word and photo on the site lives in the `content` folder, apart from
the layout. Pages never read these files themselves: they get content only
through the content module in `src/content`, which reads each file, checks
it and hands the page a typed object.

The school's owner changes content by asking an AI assistant. What it may
change and what it must refuse are in `docs/agents/owner-assistant.md`.

### Common changes

After any of these, run `npm run content:check`, then open a pull request:
its preview shows the change before it goes live.

**Post a notice.** In `content/notice.yaml`, write `text` and `showUntil`,
the last day it shows, as the comments there say. It shows at the top of
every page until the end of that day, Tampa Bay time, then takes itself
down. There is one notice at a time, so a new one replaces the old.

**Post a fishing report.** Put its photo in `public/photos/reports/`, named
as under "Swap a photo". Add a file to `content/fishing-reports/` named for
the report's web address, such as `trout-on-the-grass-flats.md`. Copy into it
the example in the comments at the top of `content/fishing-reports.yaml`,
without the `#` that starts each line, and fill in the date (usually today),
the headline, the photo and the report.

**Add a question.** In `content/questions.yaml`, add a `question` and its
`answer` under the topic it fits, as the comments there say. The home page
shows at most four questions marked `featured: true`, so to feature a new
one while four are, take `featured` off another.

**Add a proof line.** Proof lines are short, plain sentences a parent can
check, such as how long the school has taught on Tampa Bay or that an
instructor holds a captain's license. Add one only once the owner confirms
it is true today (see `docs/agents/owner-assistant.md`). In
`content/proof-lines.yaml`, add it under `proofLines` on a line of its own
starting with `- `, as the comments there say: one sentence, with no links
or bold, in quotes if it has a colon in it. The lines show in that order
under the words of "Who's teaching" on the home page and under the story on
About us. To take one down, delete its line; with none left, write
`proofLines: []` and nothing shows for them.

**Give a level its mark.** A level shows its number in a circle until it
has a mark picture, such as a badge. Put the picture in
`public/photos/marks/`, named as under "Swap a photo", ideally square with a
see-through background (a `.png`). In `content/levels.yaml`, add `mark` to
that level with its address, such as `mark: /photos/marks/level-1.png`, as
the comments there say. It shows in place of the number on the home page
and the levels page. It is only seen, not read aloud: the level's name says
which level it is. To go back to the number, take the `mark` line out.

**Swap a photo.** Photo slots are spread across the content files: each has
a `description` and an `aspectRatio`, so searching `content/` for
`aspectRatio` finds them all. The wide photo across the top of the home page
is `hero` in `content/home.yaml`; each of the home page's three doors (Just
me, My family, My kid) has its own `photo` there too, under
`whosLearning.doors`; a subject's photo, in `content/subjects/`, shows on its
class page and in the home page's "What we teach", large for the first
subject and small for the others. Put the new photo in `public/photos/`,
named in small letters, numbers and hyphens and ending `.jpg`, `.jpeg`,
`.png`, `.webp` or `.avif`, such as `boat-at-dawn.jpg`. A phone's HEIC photo
has to be saved as JPEG first. Set the slot's `src` to its address, such as
`/photos/boat-at-dawn.jpg`, and rewrite its `description` to say what the
new photo shows. Keep its `aspectRatio`: the page trims the photo to that
shape, so the subject should be near the middle. Delete the old photo's
file if no other slot uses it.

**Change a photo's shape.** A slot's `aspectRatio` is its shape, width to
height, written in quotes like `"4:5"`: `"4:5"` is upright, `"1:1"` square
and `"3:2"` wide. Change it in content to try another shape; the photo is
trimmed to it, keeping its middle. The doors' photos start upright, `"4:5"`:
above each door's name on a computer, and small beside it on a phone. The
home page's top photo has two shapes, one for each screen size, on their own
lines under `aspectRatio`: `phone`, taller, such as `"4:3"`, and `desktop`,
wide and short, such as `"5:2"`. Every other slot has one shape for both.

### Where each kind of content lives

- `content/site.yaml`: facts used across the site (school name and line,
  description, area, phone, email, sign-up link, merchandise line, search and
  email sign-up switches). The school's line, `schoolLine`, is a few words
  that go with its name, such as "Learn. Catch. Teach.", shown beside the name
  in the footer; leave it out, or leave it empty, to show the name alone. The
  phone number needs its area code so the footer and the contact page can
  offer "Call" and "Text" links. `emailCapture` switches
  the "Email me new dates" form on (see **Email sign-ups** below), and
  `hideFromSearch` keeps the site out of search engines until launch (see
  **Titles and link previews** below).
- `content/home.yaml`: the wide photo across the top of the home page
  (`hero`, with a shape for a phone and one for desktop), the headline and
  the line under it; the "Who's learning?" doors (Just me, My family, My
  kid, each with its photo, and the kids' age range); the "What we teach"
  heading; the "Who's teaching" block, the third section, after "What we
  teach" (its heading, three or four sentences about who runs the school
  and what it believes, photo and the words of its link to About us; its
  proof lines are in `content/proof-lines.yaml`); and "Pick a
  date", the heading and one line at the top of the box that closes the
  page, above the "See all dates" button (see **The home page** below).
- `content/classes.yaml`: the classes list's words for each of its four
  views (everyone, adults, families, kids), and the `subjects` list, which
  sets the order subjects appear in across the site. The first in the list
  leads the home page's "What we teach": moving another to the top makes it
  the large one.
- `content/subjects/<name>.yaml`: one file per subject (running a boat,
  fishing, conservation, gear): its name, one line, photo and class versions.
  The file name is the subject's web address (`content/subjects/fishing.yaml`
  is `/classes/fishing`), and it must be in the `subjects` list in
  `content/classes.yaml`. Each class version (a way to take the class) has:
  - `audience`: who it is for, `adults`, `families` or `kids`. A subject shows
    in a group's view of the classes list when it has a version for that group.
  - `length`: how long it runs, such as `3 hours`.
  - `startingPrice` (optional): the lowest price in dollars, such as `95`,
    shown as "From $95". The sign-up bar shows the lowest of these.
  - `signUpUrl`: that version's dates on the sign-up platform. The site uses
    it as written and never builds a sign-up address itself.

  Each subject file also lists who teaches its class, under `instructors`,
  by their ids in `content/instructors.yaml`. An id that isn't there fails
  the build, and the message lists the ids there are.

  Below "Pick your class", the page shows the subject's lists, each under
  its own heading: `whatYoullLearn`, `whatToBring` and `whatWeProvide` (side
  by side on a computer screen) and `safetyAndWeather`. Then come the
  instructors, where the class meets, then the questions about the class from
  `content/questions.yaml`, and last `takeNext`, which names one other
  subject to suggest next, by its name in the `subjects` list, such as
  `running-a-boat`; the build fails if no subject has that name. A list or
  suggestion that is left out, or left empty, leaves its section off the
  page.

  Under "What you'll learn", the page says which level the class counts
  toward, from `level`: the level's number in `content/levels.yaml`, such as
  `1`, or a placeholder such as `"[LEVEL]"` until that is decided. A number
  with no level fails the build, and the message lists the levels there are.
  So does a number in brackets, such as `[1]`, or a list: the message says to
  write the number alone. Quotes around it are fine, such as `level: "1"`.

  Where it meets comes from `location`: the id of a place in
  `content/locations.yaml`, or a placeholder such as `"[LOCATION]"` until
  that is decided. An id that isn't there fails the build, and the message
  lists the ids there are.
- `content/class-page.yaml`: the words every class page shares: the "Pick
  your class" heading, and what each group's version is called ("Adult
  class", "Family day", "Kids' camp") with one line on who it is for. The
  kids' camp also shows the age range from the "My kid" door in
  `content/home.yaml`. Then the heading of each section below it, and the
  words of the "Who teaches this class" link to About us.
- `content/instructors.yaml`: everyone who teaches, in the order About us
  shows them. Each has an `id` (how the subject files name them; it never
  shows on the site), a `name`, an `about` line and a photo. There can be one
  instructor or several.
- `content/about.yaml`: the About us page (`/about`): its title, the
  school's story (one or more paragraphs) and the safety summary (a heading
  and a list). Its instructors come from the file above, and the proof
  lines under the story from the file below.
- `content/proof-lines.yaml`: the proof lines, `proofLines`, in the order
  they show: short, plain sentences a parent can check, such as years
  teaching on Tampa Bay or a captain's license (see **Add a proof line**
  above). The one list shows in two places: under the words of "Who's
  teaching" on the home page and under the story on About us. Each line
  shows as its words alone, with no badge, icon or logo. It starts empty,
  and while it is, nothing shows for it on either page: no heading, no empty
  list and no space. A claim about a license, insurance or background
  screening goes here, and only once the owner confirms it is true.
- `content/questions.yaml`: the questions and answers, grouped by topic, and
  the words around them (the questions page's title, the headings on the home
  page and the class pages, and the "See all questions" link). The questions
  page (`/questions`) shows every topic in file order. Each question has:
  - `question` and `answer`: the answer is plain text, with no links or
    formatting. Start it with `|` and leave a blank line between paragraphs
    to write more than one.
  - `featured` (optional): `true` to show it on the home page too. The home
    page shows at most four, and a fifth fails the build with a message
    saying how many are featured.
  - `class` (optional): the subject it is about, by its name in the
    `subjects` list in `content/classes.yaml`, such as `fishing`. It shows on
    that class page too. A name that isn't in the list fails the build, and
    the message lists the names that are.
- `content/levels.yaml`: the levels, in order. Each has a `number` (1, 2, 3
  and so on, in order; the build fails if they skip or repeat), a `name`,
  `canDoAfter`, what a student can do after it, and, if it has one, a `mark`
  picture (see **Give a level its mark** above). The home page and the
  levels page show each level's mark, or its number in a circle, in order,
  joined by a line: in a row on a computer, down the side on a phone. A
  `mark` that isn't a file in `public/photos` fails the build. The file also has the words
  that go with them: the levels page's (`/levels`) title, intro and the
  words above each level's classes; the home page's Levels heading, intro and
  link words; and the class pages' "Counts toward" line and its link words.
  The levels page lists under each level the classes that count toward it.
- `content/locations.yaml`: the places where classes meet, in the order the
  Where we meet page (`/where-we-meet`) shows them. Each has an `id` (how the
  subject files name it; it never shows on the site), a `name`, an `address`
  and a `parking` note. The page links each place to the visitor's maps app
  at its address (Google Maps' own link, which opens its app on a phone that
  has it and its website elsewhere); there is no map on the page itself.
  While any of an address is a placeholder, that place has no maps link yet.
  The file also has the words that go with the places: the page's title,
  intro, parking label and maps link words, and the class pages' "Where it
  meets" heading and link words. The home page has no "Where we meet"
  section; the footer and each class page link to the page.
- `content/fishing-reports/<name>.md`: one Markdown file per fishing report.
  Its name is its web address (`/fishing-reports/<name>`), in small letters,
  numbers and hyphens. Between two `---` lines at its top it has a `date`
  (written like `2026-06-30`), a `headline` and a `photo`; below them is the
  report, in plain sentences with a blank line between paragraphs. It can
  have **bold** and *italic* words, lists, headings and links; pictures, HTML
  and code fail the build, with the line to change. Its first paragraph is
  its first lines in lists. `content/fishing-reports.yaml` has an example.
- `content/fishing-reports.yaml`: the words that go with the reports: the
  fishing reports page's (`/fishing-reports`) title, intro, what it says
  while there are none, and the back link on each report's page; and the
  home page's heading and link words. The home page shows up to the three
  newest reports as photo cards, after Levels, the newest largest with its
  first lines. Its `home.showForDays` (45) is how many days after its date
  the newest report keeps them showing; the others show beside it however
  old, each with its date. After that the home page leaves the section out,
  so an old report never looks like the latest. The site checks this each
  midnight, Tampa Bay time, with no new deploy.
- `content/contact.yaml`: the contact page (`/contact`): its title, intro and
  the headings over the phone number and the email address. The number and
  address themselves are in `content/site.yaml`, so the footer shows the
  same ones, and so does the box that closes the home page. Once the number
  is real the page has "Call" and "Text" buttons, which open the visitor's
  phone or messages app; until then it shows the placeholder.
- `content/policies.yaml` and `content/policies/<name>.md`: the policies
  page (`/policies`, "Waiver and policies" in the footer). `policies.yaml` has
  the page's title and intro. The policies are three Markdown files,
  `waiver.md`, `privacy.md` and `photo-consent.md`, shown in that order,
  each its own section with its own address: `/policies#waiver`,
  `/policies#privacy` and `/policies#photo-consent`. Between two `---` lines
  at its top a policy has its `title`, the heading over its section; below
  them is the policy, written like a fishing report's text. Their wording
  comes from the attorney, and each is a placeholder until then. A missing
  policy, or another file in the folder, fails the build.
- `content/email-capture.yaml`: the words of the "Email me new dates" form:
  its heading and line, the field's label, the line on how the address is
  used and how to unsubscribe (from the attorney), the words of its link to
  the privacy policy, and what it says when sending works and when it
  fails. They are checked while the form is switched off too.
- `content/not-found.yaml`: the words on the page shown for an unknown address.
- `content/notice.yaml`: the notice, one line at the top of every page for a
  time-sensitive change of plan. It needs `text` and `showUntil`, the last
  day it shows, written like `2026-06-30`. A notice without that date fails
  the build. Leave the file with no fields in it when there is no notice.

Each file explains its own fields in comments at the top.

### The home page

From top to bottom:

1. The wide photo, the headline and its line, then the "Who's learning?"
   doors and the "See all dates" link (`content/home.yaml`).
2. "What we teach": the first subject in the `subjects` list in
   `content/classes.yaml` leads, with a large photo, its name and line,
   taking about half the row on a computer; the others sit beside it as
   rows, each a small photo with its name and line. On a phone the lead
   comes first, then the rows. Each links to its class page.
3. "Who's teaching", with its proof lines (`content/home.yaml`,
   `content/proof-lines.yaml`).
4. Levels: each level's mark, or its number in a circle, in order, joined
   by a line, with its name and what a student can do after it
   (`content/levels.yaml`).
5. Fishing reports: up to the three newest as photo cards, the newest
   largest, while the newest is recent (`content/fishing-reports.yaml`).
   Left out otherwise.
6. The closing section: the featured questions (`content/questions.yaml`)
   on one side and, beside them on a computer or after them on a phone, a
   box with "Pick a date" (`content/home.yaml`), the "See all dates" button,
   the "Email me new dates" form while it is switched on
   (`content/email-capture.yaml`), and "Text or call" with the school's
   phone number (`content/site.yaml`).

"Pick a date" and "Where we meet" are not sections of their own. The Where
we meet page is unchanged, linked from the footer and each class page.

### Across all content

**Placeholders.** A fact that is not decided yet is written in square
brackets and capitals, such as `[PHONE]` or `[EMAIL]`. It needs at
least one capital letter: a number in brackets, such as `[8]`, is no
placeholder, so nothing highlights it or stops the launch for it. Write a
number not decided yet as words, such as `[GROUP SIZE]`. Placeholders
show with a yellow highlight on the page so nobody mistakes them for real
content. A value or a line of a list that is, or starts with, a
placeholder goes in quotes, like `phone: "[PHONE]"` or
`- "[PRICE] per person"`: without them YAML reads the brackets as a list,
so the build stops and says to add them.

- `npm run content:placeholders` lists every placeholder left: its file, its
  field and the placeholder, then the total. That is the list of facts the
  owner still has to give. A field inside a list is numbered from 0, so
  `content/subjects/fishing.yaml: "versions.0.signUpUrl" has [SIGN-UP URL]`
  is the first class version's sign-up link.
- `npm run launch:check` fails and prints the same list while any
  placeholder is left, and passes when none are. It also fails while the
  content has a problem the build would report, so it can't pass on the
  wrong folder. Run it before launch. It is not part of `npm run build`, so
  previews still build with placeholders.

Both search every YAML and Markdown file in the content folder (a Markdown
file's front matter and its text), the proof lines included, and only the
values in them. The bracketed examples in the files' comments are never
listed. Both read `CONTENT_DIR` like the build does.

**One instructor or several.** No page or component has anyone's name in it:
names come only from `content/instructors.yaml`. Words that change with how
many instructors there are come in two forms in content, `one` and `several`,
and the site picks the one that fits: About us's heading over the
instructors, and the link to About us on each class page (counting that
class's instructors). Adding an instructor needs no other change.

**Photos.** A photo slot has a `description` (what the photo shows, read
aloud to people who can't see it) and an `aspectRatio` such as `"4:3"`,
except the home page's top photo, which has one for a phone and one for
desktop (see **Change a photo's shape** above). Put the photo file in
`public/photos` and set `src: /photos/<file>`. Until there is a photo, leave
`src` out and a labelled "Photo to come" panel shows. The site loads a
smaller copy of each photo, sized for the screen and the slot, and the
home page's top photo first.

**Dates.** Dates in content are days on Tampa Bay. A notice shows until
midnight at the end of its `showUntil` day there, whatever time zone the
server is in. Pages are built ahead of time, and a deploy only happens when
something changes, so each page is also built again by the server on its own
from the next midnight on Tampa Bay. An ended notice is gone within five
minutes of midnight, without a new deploy. Anything else that depends on the
date should do the same (see `src/components/site-notice.tsx`).

**Checking.** The build checks every content file first. If a field is
missing or wrong, or a photo file doesn't exist, the build (and so the
preview) fails with a message naming the file and the field, for example:

```text
content/home.yaml: "hero.aspectRatio" must be written like "4:3".
```

When the live site's server builds a page again on its own, it reads the
content files again but can't check photo files, which the host serves
separately. Photos are checked by the build, and by `npm run content:check`
and `npm run launch:check`.

**Email sign-ups.** Under "Pick a date", in the box at the end of the home page, a
visitor who finds no date that works can leave an email address, and
nothing else, to hear when new classes open. It is switched off until
`emailCapture` is `true` in `content/site.yaml`; while it is off, nothing of
it is on the site and the site takes no address. The form sends the
address to the site's one handler, `/api/email-signup`, which sends it on to
`EMAIL_SIGNUP_URL` (see **Environment variables**) as a POST with the JSON
body `{"email": "someone@example.com"}`. Where sign-ups are kept, such as a
spreadsheet or a newsletter tool that takes a "webhook", is chosen there,
outside this repo. The visitor sees the confirmation once the address is
sent on, and the failure message if it can't be: if `EMAIL_SIGNUP_URL` isn't
set, if it doesn't answer within ten seconds, or if it answers with an
error. Each failure is written to the site's function log on Netlify. To
switch it on:

1. Set `EMAIL_SIGNUP_URL` on Netlify, for deploy previews as well as
   production.
2. In a pull request, set `emailCapture: true`.
3. On that pull request's deploy preview, sign up with a test address and
   check it reached the destination. Merge once it has.

**Pages in the menu and the footer.** The footer lists every page, and the
header menu some of them, both from `pages` in `src/navigation.ts`, in its
order. A page's `menu` there says where it is listed:

- `menu: "always"`, in the menu at every size: Classes, Levels, Fishing
  reports, About us and Questions, then the "See all dates" button.
- `menu: "phone"`, in the menu on a phone only: Contact, after those five
  and before "See all dates". The Menu button's list has room for it; the
  row across the top on desktop doesn't.
- No `menu`, in the footer only: Home, Where we meet, and Waiver and
  policies. The school name at the top of every page is the link home.

To move a page into or out of the menu, set or remove its `menu`, and move
its line in `pages` to change where it sits (the footer follows the same
order). Then update the browser tests that say where it is listed: the lists
at the top of `tests/e2e/site-shell.spec.ts` and the page's own spec. On
desktop the school name, the `"always"` pages and "See all dates" share one
row, with room for five pages beside a name as long as "Tampa Bay Fishing
School"; a longer name puts the pages and the button together on one row
under it. A sixth `"always"` page would not fit, and the browser tests say
so: take another one out, or make it `"phone"`.

A page is added to `pages` when it is built, so the menu and footer never
link to "page not found". Each subject's class page is reached from the
classes list and the home page's "What we teach", not the menu.

**Titles and link previews.** Each page's title, in the browser tab, search
results and link previews, is its own title followed by the school's name,
such as "Fishing | Tampa Bay Fishing School". Its description, the line
under the title in search results and link previews, is the line the page
already has:

- the home page and the questions page: the school's `description` in
  `content/site.yaml`, which is also every other page's while it has none;
- the classes list: the school's description, and each group's view the line
  on its door on the home page (`content/home.yaml`);
- a class page: its subject's one line (`summary`);
- a fishing report: its first paragraph;
- About us: the story's first paragraph;
- the levels, Where we meet, fishing reports, contact and policies pages:
  their `intro`.

The home page's title is its headline. A link preview also names the
school, and each page names its own address in full, as the one address
search engines should list it under. On the live site, that address starts
with the site's main address, which Netlify gives each build (see `URL`
under **Environment variables**), so it follows the domain once one is
added. On a deploy preview, it starts with the preview's own address, so a
link to a preview shows that preview. The site also has a sitemap,
`/sitemap.xml`, that lists every page by that address: the
pages in `src/navigation.ts`, each view of the classes list, each class page
and each fishing report. A new page that is none of those is added to
`src/app/sitemap.ts`.

While `hideFromSearch` is `true` in `content/site.yaml`, every page asks
search engines not to list it, and the robots file, `/robots.txt`, asks them
not to look at any page. Once it is `false`, pages may be listed, and the
robots file lets search engines look at every page and points them to the
sitemap. Switching it is the last launch step (see **Handover checklist**).
A deploy preview is hidden from search either way, so it is never listed
in place of the live site.

**Design tokens.** Colours, type sizes, spacing, widths and corner radii are
defined once, named by role, at the top of `src/app/globals.css`. Components
use only those tokens, so the brand can be swapped in there later.

## Tests

- `src/content/*.test.ts` test the content module directly with Node's
  built-in test runner. So does `src/deploy.test.ts`, for which deploy a
  build is for and the address its pages name.
- `tests/e2e` holds browser tests. They build the site from the fixture
  content in `tests/fixtures/content` and load it at a phone and a desktop
  size, including an automated accessibility scan. They build into `.next`,
  so run `npm run build` again afterwards before `npm start`.
- A second test server serves a copy of the same build with its clock set to
  a later day (`tests/e2e/servers.ts`), to check that what depends on the
  date, such as the notice, changes on the live site without a new build.
- One fixture fishing report is dated the day the browser tests run, so the
  home page shows it; `tests/e2e/write-fresh-report.ts` writes it before the
  build, and it isn't committed. The other three are dated long ago, so the
  home page shows three of the four.
- The fixture content switches email sign-ups on, hides the site from
  search, gives the school a line, leaves every photo to come and has no
  proof lines and no level marks. A third test server serves a separate
  build of a copy of it with both switches flipped, email sign-ups off and
  the site shown to search engines, the school's line left out, the home
  page's top photo, door photos and subjects' photos filled in with photos
  from `public/photos`, the proof lines in `tests/e2e/proof-lines.ts` added,
  and the changes in `tests/e2e/switches-flipped-content.ts`: the subjects
  in another order, a level's mark picture, and one fishing report, dated
  the day the tests run, in place of the four
  (`tests/e2e/serve-switches-flipped.ts`), built before the main build.
  Sign-ups go to a stub that keeps what it is sent
  (`tests/e2e/stub-signup-destination.ts`); most of the form's tests stub
  the handler in the browser instead.

## Rules for this repo

1. No keys or tokens in the repo. Every environment variable the site reads is
   listed in `.env.example`, with no real values.
2. Dates, exact prices and open spots never go in this repo. They live on the
   sign-up platform, and the site links to it. The exceptions are a class
   version's starting price, shown as "From $95", and the dates the site
   needs to work: a notice's `showUntil` and a fishing report's `date`.
3. Site content (text, photos, posts, questions and answers) lives in plain,
   easy-to-find files, separate from layout, so words can change without
   touching the design.
4. Every change goes through a pull request. Each pull request gets a preview
   link to check before it is merged.

**Branch protection.** Nothing in the repo can enforce rule 4: the repo's
owner, someone with admin rights to it on GitHub, has to switch on branch
protection for `main`. In the repo's Settings on GitHub, under Branches, add
a rule for `main` that requires a pull request before merging. Until then,
anyone who can write to the repo, an AI assistant included, can push to
`main` directly.

## Environment variables

Add each new one to `.env.example` and to this section.

- `CONTENT_DIR` (optional): the content folder to build the site from,
  relative to the project folder. Defaults to `content`. The browser tests
  set it to `tests/fixtures/content`. Leave it unset on Netlify.
- `CONTEXT`, `URL` and `DEPLOY_PRIME_URL` (set by Netlify): which deploy a
  build is for, and its address, which each page's full address starts with
  (see **Titles and link previews** and `src/deploy.ts`). Netlify sets them
  in every build: `CONTEXT` is `production` for the live site and
  `deploy-preview` for a pull request's preview; `URL` is the site's main
  address, its own domain once one is added and its netlify.app address
  until then; `DEPLOY_PRIME_URL` is the preview's own address. The live site
  is named by `URL`, and anything else Netlify builds by `DEPLOY_PRIME_URL`,
  and is hidden from search. Don't set them on Netlify. Where `CONTEXT`
  isn't set, such as on your own computer, the build follows
  `hideFromSearch` like the live site, at `URL` or else
  `http://localhost:3000`. The build writes all three into the site (see
  `next.config.ts`), so a change shows from the next deploy. The browser
  tests build as the live site, with `URL` set to
  `https://fixture-school.example.com`.
- `EMAIL_SIGNUP_URL` (optional): where email sign-ups go, a web address
  starting with `https://` that takes a POST with the JSON body
  `{"email": "..."}` (see **Email sign-ups**). Set it on Netlify, in the
  project's environment variables, never in this repo: such an address
  often has a secret in it. While it is unset, or doesn't start with
  `https://`, every sign-up fails with the form's failure message. The
  browser tests set it to their stand-in destination, which is the one
  exception: `http://` to the same computer.

## Deploys

Pull requests get a Netlify deploy preview. Production builds are switched off
in `netlify.toml` while the site is under construction.

## Handover checklist

For when the business has its own accounts:

- [ ] Transfer this repo to the business's GitHub organization.
- [ ] Check that branch protection for `main` is on there (see "Branch
      protection" above).
- [ ] Create a new Netlify project under the business account from this repo.
- [ ] Remove the `ignore` line from `netlify.toml` so production deploys run.
- [ ] Add the custom domain in Netlify.
- [ ] Replace every placeholder (phone, email, sign-up links, analytics)
      with the business's own, until `npm run launch:check` passes.
- [ ] If the site should take email sign-ups: set `EMAIL_SIGNUP_URL` in the
      new Netlify project, then switch `emailCapture` on (see
      **Email sign-ups**).
- [ ] Last, once everything above is done and the site is live on its own
      domain: show it to search engines. In a pull request, set
      `hideFromSearch: false` in `content/site.yaml`. Until then, a search
      engine could list placeholder pages, or list them under the wrong
      address. Once it is merged and deployed, check on the live site that
      `/robots.txt` says `Allow: /` and names the sitemap, and that the
      sitemap's addresses start with the domain.
