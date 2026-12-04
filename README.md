# Fishing school site

Website for a Tampa Bay fishing and boating school. The business name, domain
and brand are not chosen yet, so the site uses placeholders for now.

Class sign-up, payments and waivers do not live here. They run on a separate
sign-up platform, and this site links out to it.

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

- `content/site.yaml`: facts used across the site (school name, description,
  area, phone, email, sign-up link, merchandise line, search and email
  sign-up switches). The phone number needs its area code so the footer can
  offer "Call" and "Text" links.
- `content/home.yaml`: the home page headline, supporting line and hero
  photo; the "Who's learning?" doors (Just me, My family, My kid, with the
  kids' age range); the "What we teach" heading; and the "Who's teaching"
  block (its heading, two or three sentences, photo and the words of its
  link to About us).
- `content/classes.yaml`: the classes list's words for each of its four
  views (everyone, adults, families, kids), and the `subjects` list, which
  sets the order subjects appear in across the site.
- `content/subjects/<name>.yaml`: one file per subject (fishing, running a
  boat, conservation, gear): its name, one line, photo and class versions.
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
- `content/class-page.yaml`: the words every class page shares: the "Pick
  your class" heading, and what each group's version is called ("Adult
  class", "Family day", "Kids' camp") with one line on who it is for. The
  kids' camp also shows the age range from the "My kid" door in
  `content/home.yaml`. It also has the "Who teaches this class" heading and
  the words of its link to About us.
- `content/instructors.yaml`: everyone who teaches, in the order About us
  shows them. Each has an `id` (how the subject files name them; it never
  shows on the site), a `name`, an `about` line and a photo. There can be one
  instructor or several.
- `content/credentials.yaml`: the school's credentials, such as a licence or
  insurance, each with a `confirmed` switch (true or false), the heading
  shown over them, and the words shown after one that is not confirmed yet
  (on previews only). See "Previews and the live site" below.
- `content/about.yaml`: the About us page (`/about`): its title, the
  school's story (one or more paragraphs) and the safety summary (a heading
  and a list). Its instructors and credentials come from the two files above.
- `content/not-found.yaml`: the words on the page shown for an unknown address.
- `content/notice.yaml`: the notice, one line at the top of every page for a
  time-sensitive change of plan. It needs `text` and `showUntil`, the last
  day it shows, written like `2026-06-30`. A notice without that date fails
  the build. Leave the file with no fields in it when there is no notice.

Each file explains its own fields in comments at the top.

**Placeholders.** A fact that is not decided yet is written in square
brackets and capitals, such as `[PHONE]` or `[SCHOOL NAME]`. Placeholders
show with a yellow highlight on the page so nobody mistakes them for real
content.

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
file's front matter and its text), and only the values in them. The
bracketed examples in the files' comments are never listed. Both read
`CONTENT_DIR` like the build does.

**One instructor or several.** No page or component has anyone's name in it:
names come only from `content/instructors.yaml`. Words that change with how
many instructors there are come in two forms in content, `one` and `several`,
and the site picks the one that fits: About us's heading over the
instructors, and the link to About us on each class page (counting that
class's instructors). Adding an instructor needs no other change.

**Previews and the live site.** A credential shows on the live site only
once its `confirmed` switch is true. Until then, preview links show it with
the placeholder highlight and "(not confirmed yet)", so it can be checked,
and the live site leaves it out. The site tells the two apart from Netlify's
`CONTEXT`: a build whose `CONTEXT` is `deploy-preview` or `branch-deploy` is
a preview, and any other build counts as the live site, including one with
no `CONTEXT`, such as on a laptop. The live server builds pages again on its
own (see "Dates" below) and may not have `CONTEXT` then, so `next.config.ts`
fixes the build's value into the site, and a page built again gives the same
answer. To see a preview locally, run `CONTEXT=deploy-preview npm run dev`.
Credentials that are not confirmed are not placeholders: the launch check
passes with them, since the live site never shows them.

**Photos.** A photo slot has a `description` (what the photo shows, read
aloud to people who can't see it) and an `aspectRatio` such as `"4:3"`.
Put the photo file in `public/photos` and set `src: /photos/<file>`. Until
there is a photo, leave `src` out and a labelled "Photo to come" panel shows.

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
separately. Photos are checked by the build.

**Pages in the menu.** The header menu and the footer list the pages in
`src/navigation.ts`. A page is added there when it is built, so the menu and
footer never link to "page not found". Each subject's class page is reached
from the classes list and the home page's subject tiles, not the menu.

**Design tokens.** Colours, type sizes, spacing, widths and corner radii are
defined once, named by role, at the top of `src/app/globals.css`. Components
use only those tokens, so the brand can be swapped in there later.

## Tests

- `src/content/*.test.ts` test the content module directly with Node's
  built-in test runner.
- `tests/e2e` holds browser tests. They build the site from the fixture
  content in `tests/fixtures/content` and load it at a phone and a desktop
  size, including an automated accessibility scan. They build into `.next`,
  so run `npm run build` again afterwards before `npm start`.
- A second test server serves a copy of the same build with its clock set to
  a later day (`tests/e2e/servers.ts`), to check that what depends on the
  date, such as the notice, changes on the live site without a new build.
- The browser tests build the site as a deploy preview, so credentials that
  are not confirmed show, highlighted. The second server runs with `CONTEXT`
  set to `production`, to check that a page it builds again keeps the
  build's answer. `src/content/people.test.ts` covers the live site, which
  never shows them.

## Rules for this repo

1. No keys or tokens in the repo. Every environment variable the site reads is
   listed in `.env.example`, with no real values.
2. Dates, exact prices and open spots never go in this repo. They live on the
   sign-up platform, and the site links to it. The one exception is a class
   version's starting price, shown as "From $95".
3. Site content (text, photos, posts, questions and answers) lives in plain,
   easy-to-find files, separate from layout, so words can change without
   touching the design.
4. Every change goes through a pull request. Each pull request gets a preview
   link to check before it is merged.

## Environment variables

Add each new one to `.env.example` and to this section.

- `CONTENT_DIR` (optional): the content folder to build the site from,
  relative to the project folder. Defaults to `content`. The browser tests
  set it to `tests/fixtures/content`. Leave it unset on Netlify.
- `CONTEXT` (set by Netlify): which kind of build this is, `production`,
  `deploy-preview` or `branch-deploy`. Previews show credentials that are not
  confirmed yet; anything else, including no value, counts as the live site.
  It is read while the site is built and fixed into it. Never set it on
  Netlify. Set it to `deploy-preview` locally to see what a preview shows.

## Deploys

Pull requests get a Netlify deploy preview. Production builds are switched off
in `netlify.toml` while the site is under construction.

## Handover checklist

For when the business has its own accounts:

- [ ] Transfer this repo to the business's GitHub organization.
- [ ] Create a new Netlify project under the business account from this repo.
- [ ] Remove the `ignore` line from `netlify.toml` so production deploys run.
- [ ] Add the custom domain in Netlify.
- [ ] Replace every placeholder (name, phone, email, analytics) with the
      business's own, until `npm run launch:check` passes.
