# Country Finder

Seven small games for learning the countries of the world: three on a blank
map that gets coloured in as you go, two with their flags and two with their
shapes. They run in the browser.

Play at **https://geo-games.jarne-rolf.de**

- **Find it**: you get a name, or a flag if you choose, and click the country
  on the map.
- **Name it**: one country is shown in black and you type its name.
- **Name them all**: you type every country you can think of, and each one
  appears on the map.
- **Name the flag**: you see a flag and type its country, with suggestions as
  you type. A hint shows four countries to choose from, and in easy mode every
  flag comes with four.
- **Pick the flag**: you get a name and pick its flag out of four.
- **Name the shape**: you see the outline of a country and type its name. It
  works like Name the flag, with the same hint and the same easy mode.
- **Pick the shape**: you get a name, or a flag if you choose, and pick its
  outline out of four.

Each game can be played on 23 maps (the flag and shape games with the flags
and outlines of a map's countries): 18 regions (Central Asia, the Caribbean,
Western Africa, ...), four whole continents, and the world with all 197
countries.

## Features

- Zoomable, pannable maps, with round markers for countries too small to click.
- Hints, a timer and a progress strip. A finished round shows how each country
  went and offers a practice round for the ones you missed.
- Every country has one of six colours, and no two neighbours share one. How a
  country was answered shows in the fill: solid for the first try, striped
  after a hint or extra tries, dotted when it was not guessed.
- Typed names ignore case, accents and punctuation, and common alternatives
  are accepted (USA, Ivory Coast, Czech Republic, St. Lucia, ...).
- An explore mode to look around a map without being quizzed.
- Find it and Pick the shape can ask for a country by its name, by its name
  and flag, or by its flag alone. The choice is made on the map list, holds
  for both games and is remembered in the browser. Best results do not
  depend on it. Where two flags on a map look the same, the name is shown too.
- A training setting limits a round to a number of countries of your choice,
  say 20 of the world's 197, picked at random each round. It is made on the
  map list, holds for every game and is remembered in the browser. In Name
  them all the countries of the round are left light on the map and the rest
  is shaded. Training rounds are not kept as best results. A map with no more
  countries than the number is played whole and counts as always.
- Flag and shape questions are scored like map questions: first try, after a
  hint or extra tries, or not guessed. Flags that look the same (Indonesia and
  Monaco, Chad and Romania) are never offered together.
- An outline fills its picture whatever the size of the country, and shows the
  country's main body with the islands near it. Parts far away are left out
  (French Guiana, Hawaii, Svalbard, the Canary Islands, ...), because they
  would shrink the rest to a speck. Atoll states are drawn as dots.
- Best results are kept per game and map in the browser's local storage, for
  rounds of the whole map only.
- Accounts are optional. Without one the games are the same, and your results
  never leave your browser. Signed in with Google, under a username you
  choose, every round of a whole map and every training round you finish is
  kept: you get a history, stats down to each country (which ones you miss
  most), and a place on the leaderboards.
- A leaderboard for each game on each map, for this week, this month and all
  time. A player's best round of the whole map counts: the most countries on
  the first try, then the shortest time. Easy mode has boards of its own.
  Weeks begin on Monday and months on the 1st, at 00:00 UTC.
- Light and dark colour schemes, and a layout that works on phones.

## Getting started

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Other commands:

| Command            | What it does               |
| ------------------ | -------------------------- |
| `npm run build`    | Production build           |
| `npm run start`    | Serve the production build |
| `npm run lint`     | Lint with ESLint           |
| `npx tsc --noEmit` | Type-check                 |

Every page is prerendered, so the app can be hosted anywhere Next.js runs.
Started like this, the site has no accounts, history or leaderboards: those
need Supabase, as described next, and everything else works without it.

### Accounts and leaderboards

Accounts, rounds and leaderboards live in [Supabase](https://supabase.com).
The site talks to it from the browser, so pages stay prerendered. The
database's side of it is in `supabase/`: tables, row level security and the
functions that check and store a round.

To run it on your machine you need [Docker](https://www.docker.com). The
Supabase CLI comes with `npm install`.

```bash
npm run db:start
cp .env.example .env.local
```

`db:start` prints an API URL, a publishable key and a secret key. Put them
into `.env.local`, then start `npm run dev` on port 3220, which is where the
local stack expects the site:

```bash
npm run dev -- --port 3220
```

The local stack has test players, made by `supabase/seed.sql`: the account
page offers to sign in as one of them when Supabase is a local address. They
come with rounds, so the leaderboards are not empty. To try "Sign in with
Google" locally as well, see `supabase/.env.example`.

| Command            | What it does                                              |
| ------------------ | --------------------------------------------------------- |
| `npm run db:start` | Start the local Supabase stack                            |
| `npm run db:stop`  | Stop it                                                   |
| `npm run db:reset` | Rebuild the local database from the migrations and seed   |
| `npm run db:test`  | Run the database tests in `supabase/tests/`               |
| `npm run db:types` | Rewrite `lib/database.types.ts` from the local database   |
| `npm run db:maps`  | Check that the maps in the database match `lib/countries.ts` |

For a hosted site:

1. Create a Supabase project, in a region of the European Union if the site
   is for people there, and set `NEXT_PUBLIC_DATABASE_PLACE` to say where
   (for example `Frankfurt, Germany`).
2. In the Google Cloud console, create an OAuth client with
   `https://<project-ref>.supabase.co/auth/v1/callback` as an authorised
   redirect URI.
3. In the Supabase dashboard, enable the Google provider with that client,
   set the site URL to the address of your site, add `<your site>/account` to
   the redirect URLs, and leave email sign-in off.
4. Push the database: `npx supabase link --project-ref <project-ref>`, then
   `npx supabase db push --remote`.
5. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and
   `SUPABASE_SECRET_KEY` where the site is built and run. The secret key is
   used by the server for one thing, deleting an account, and must not be
   public.

Scores are worked out in the browser. The database refuses rounds that cannot
have been played (the wrong number of countries, an impossible time), but it
cannot prove that a round was played. To take a player off the leaderboards,
set `hidden` on their row in the `profiles` table. That holds even if they
delete the account and come back with the same Google account: while a player
is hidden, a hash of Google's id for their account is kept in
`hidden_accounts`, and a new profile of the same Google account starts out
hidden. Setting `hidden` back to false removes the hash.

A leaderboard is worked out from the rounds each time it is asked for, which
is fast for thousands of rounds on a board and slows down in the hundreds of
thousands. The migration says what to do should a board get there.

The hosted site counts page views with
[Vercel Web Analytics](https://vercel.com/docs/analytics), which uses no
cookies and does not identify visitors. It is only switched on when the app is
built on Vercel; a copy hosted anywhere else collects nothing.

If you host your own copy, set `NEXT_PUBLIC_SITE_URL` to its address (for
example `https://maps.example.org`) when building. Canonical links, the sitemap
and the social preview use it.

### Legal pages

The site has a privacy notice (`/privacy`), a legal notice (`/legal-notice`,
the German Impressum) and, where it has accounts, terms of use (`/terms`).
They need to say who runs the site, which is not in the code: set
`NEXT_PUBLIC_OPERATOR_NAME`, `NEXT_PUBLIC_OPERATOR_ADDRESS` (lines parted by
semicolons) and `NEXT_PUBLIC_OPERATOR_EMAIL` when building, as in
`.env.example`. Without them the three pages and the links to them are left
out, which is fine on your own machine and not for a public site.

The texts describe what this code does: the parts about Vercel are shown when
the site is built on Vercel, the parts about accounts when Supabase is set
up, and `NEXT_PUBLIC_DATABASE_PLACE` says where the database is. They were
written for a site run by a private person in Germany and are no legal
advice. If you run a copy, read them, and change them where your site
differs: another host, another country, a company, or anything added that
handles data. Whoever changes what the site stores or whom it talks to
changes `app/privacy/page.tsx` with it.

## How it is built

The app uses [Next.js](https://nextjs.org) (App Router), React, TypeScript and
Tailwind CSS. Maps are drawn as SVG with [d3-geo](https://d3js.org/d3-geo) and
[d3-zoom](https://d3js.org/d3-zoom).

| Path                 | Contents                                                          |
| -------------------- | ----------------------------------------------------------------- |
| `lib/countries.ts`   | The 197 countries, their regions, and the 23 maps                 |
| `lib/geo.ts`         | Country shapes, map projections and the colouring of the map      |
| `lib/names.ts`       | Matching typed names, including alternative names                 |
| `lib/palette.ts`     | The six map colours                                               |
| `lib/games.ts`       | The list of games                                                 |
| `lib/pictures.ts`    | What differs between the flag and the shape games, and the four options of a question |
| `lib/flags.ts`       | Flag addresses and look-alike flags                               |
| `lib/outlines.ts`    | Outline addresses                                                 |
| `lib/outlineSvg.ts`  | Draws a country's outline and decides which of its parts are in it |
| `lib/site.ts`        | Site name, address and page metadata                              |
| `lib/supabase.ts`    | The connection to Supabase, and whether the site has accounts     |
| `lib/account.ts`     | Who is signed in, signing in and out, the username                |
| `lib/rounds.ts`      | Saving a round, and reading history, stats and leaderboards       |
| `lib/shareImage.tsx` | Draws the pictures shown when a link is shared                    |
| `app/_components/`   | The map view and the pieces the games share                       |
| `app/play/`          | Find it                                                           |
| `app/name-it/`       | Name it                                                           |
| `app/name/`          | Name them all                                                     |
| `app/name-flag/`     | Name the flag                                                     |
| `app/pick-flag/`     | Pick the flag                                                     |
| `app/name-shape/`    | Name the shape                                                    |
| `app/pick-shape/`    | Pick the shape                                                    |
| `app/flag/`          | The flag images, prerendered from the flag-icons package          |
| `app/outline/`       | The outline images of the shape games, prerendered as SVG         |
| `app/thumb/`         | The small map images on the front page, prerendered as SVG        |
| `app/share/`         | The picture shown when a game on one map is shared                |
| `app/account/`       | Signing in, the username, stats, history, deleting the account    |
| `app/leaderboards/`  | The leaderboards                                                  |
| `app/api/account/`   | Deletes an account, the one thing the server does for accounts    |
| `app/privacy/`, `app/legal-notice/`, `app/terms/` | The legal pages                      |
| `lib/operator.ts`    | Who runs the site, read from the environment                      |
| `supabase/`          | Database migrations, tests, seed data and local configuration     |

`AGENTS.md` is written by Next.js for coding agents and is kept in the repo
because `next dev` re-creates it.

## Which countries, and which regions

The 197 countries are the 193 member states of the United Nations, the two
observer states (Vatican City and Palestine), and Kosovo and Taiwan. Regions
follow the [United Nations geoscheme](https://unstats.un.org/unsd/methodology/m49/).
Borders are drawn as they appear in the Natural Earth data; neither the list
nor the borders are a statement on any territorial dispute.

## Data and credits

- Country shapes: [Natural Earth](https://www.naturalearthdata.com), public
  domain, in the 1:50m edition packaged as
  [world-atlas](https://github.com/topojson/world-atlas) (ISC). Tuvalu is too
  small to appear at that scale and is drawn as a marker. The outlines of the
  shape games are drawn from the more detailed 1:10m edition of the same data.
- Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT), which draws
  every flag in a 4:3 box. Flags that are not 4:3 in reality (Switzerland,
  Nepal, Qatar, ...) are therefore not shown in their true proportions.
- Map colours: the "light" qualitative scheme by
  [Paul Tol](https://personal.sron.nl/~pault/), chosen because it stays
  distinguishable for colour-blind readers.
- Typeface: [Archivo](https://fonts.google.com/specimen/Archivo), SIL Open
  Font License, loaded through `next/font`.

## Contributing

Issues and pull requests are welcome. Before opening a pull request, please
run `npm run lint`, `npx tsc --noEmit` and `npm run build`, and
`npm run db:test` if you changed anything in `supabase/`.

## License

Copyright © 2026 Jarne Rolf

This program is free software: you can redistribute it and/or modify it under
the terms of the GNU Affero General Public License, version 3, as published by
the Free Software Foundation. It is distributed in the hope that it will be
useful, but without any warranty. See [LICENSE](LICENSE) for the full text.

In short: you may use, change and share the code, but if you distribute a
modified version, or run one as a website for others, you must make its source
available under the same license.
