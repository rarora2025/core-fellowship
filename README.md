# CORE Fellowship

Website for CORE Fellowship, a program by the Columbia Organization of Rising Entrepreneurs that matches Columbia students with early-stage startups.

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · Framer Motion · Lucide

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

### Settings (`.env.local`)

Copy `.env.example` to `.env.local` and fill in what you have. Nothing in it is ever committed.

- **Supabase** (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`): without them the site saves to files on your laptop, so you won't see anyone else's applicants.
- **Claude** (`ANTHROPIC_API_KEY`): for the "top 1% interest" step, where the AI judges how niche an answer is and asks the next question. Each person running the site needs a key in their own `.env.local`: either make one at https://console.anthropic.com/settings/keys or get the team's key sent to you privately (never over GitHub). Without a key the step still works, counting one level per answer.
- **Database tables**: run `supabase/schema.sql`, then the other files in `supabase/`, once in the Supabase SQL Editor.

On a deployed site (Vercel) the same values go into the project's environment variables, and then they work for everyone who opens the site. Vercel gives a free `*.vercel.app` address, so a domain isn't needed to deploy.

## Structure

```
src/
  app/                  routes, layout, global styles and design tokens
  components/
    ui/                 shadcn/ui primitives (button, ...)
    site/               site chrome (navbar, logo)
    hero/               hero section and the connections visual
    motion/             shared easing curves
  content/site.ts       all copy and links in one place
  lib/utils.ts          cn() helper
```

## Design tokens

Defined in `src/app/globals.css`:

- Canvas `#ffffff`, ink `#0b0d12`, muted text `#5c6370`
- Columbia blue `#b9d9eb` with `columbia-soft`, `columbia-deep`, `columbia-ink` variants
- Type: Geist (sans) for UI and headlines, Instrument Serif italic for accents
- Fluid display sizes: `text-display`, `text-headline`, `text-lede`

## Content rules

No invented stats, testimonials, partner names, or program policies. Anything unconfirmed should be an obvious, editable placeholder in `src/content`.

## Status

- [x] Foundation, nav, hero
- [ ] How it works
- [ ] For students / for startups
- [ ] FAQ
- [ ] Student and startup application flows
