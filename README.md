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
npm run dev     # http://localhost:3000
npm run build
npm run lint
```

## Rules for this repo

1. No keys or tokens in the repo. Every environment variable the site reads is
   listed in `.env.example`, with no real values.
2. Dates, prices and open spots never go in this repo. They live on the sign-up
   platform, and the site links to it.
3. Site content (text, photos, posts, questions and answers) lives in plain,
   easy-to-find files, separate from layout, so words can change without
   touching the design.
4. Every change goes through a pull request. Each pull request gets a preview
   link to check before it is merged.

## Environment variables

None yet. Add each new one to `.env.example` and to this section.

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
      business's own.
