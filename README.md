# Country Finder

Three small games for learning where the countries of the world are. They run
in the browser on a blank map that gets coloured in as you go.

Play at **https://geo-games.jarne-rolf.de**

- **Find it**: you get a name and click the country on the map.
- **Name it**: one country is shown in black and you type its name.
- **Name them all**: you type every country you can think of, and each one
  appears on the map.

Each game can be played on 23 maps: 18 regions (Central Asia, the Caribbean,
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
- Best results are kept per game and map in the browser's local storage.
  There are no accounts, and your results never leave your browser.
- Light and dark colour schemes, and a layout that works on phones.

## Getting started

You need [Node.js](https://nodejs.org) 20.9 or newer.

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

The hosted site counts page views with
[Vercel Web Analytics](https://vercel.com/docs/analytics), which uses no
cookies and does not identify visitors. It is only switched on when the app is
built on Vercel; a copy hosted anywhere else collects nothing.

If you host your own copy, set `NEXT_PUBLIC_SITE_URL` to its address (for
example `https://maps.example.org`) when building. Canonical links, the sitemap
and the social preview use it.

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
| `lib/site.ts`        | Site name, address and page metadata                              |
| `app/_components/`   | The map view and the pieces the games share                       |
| `app/play/`          | Find it                                                           |
| `app/name-it/`       | Name it                                                           |
| `app/name/`          | Name them all                                                     |
| `app/thumb/`         | The small map images on the front page, prerendered as SVG        |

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
  small to appear at that scale and is drawn as a marker.
- Map colours: the "light" qualitative scheme by
  [Paul Tol](https://personal.sron.nl/~pault/), chosen because it stays
  distinguishable for colour-blind readers.
- Typeface: [Archivo](https://fonts.google.com/specimen/Archivo), SIL Open
  Font License, loaded through `next/font`.

## Contributing

Issues and pull requests are welcome. Before opening a pull request, please
run `npm run lint`, `npx tsc --noEmit` and `npm run build`.

## License

Copyright © 2026 Jarne Rolf

This program is free software: you can redistribute it and/or modify it under
the terms of the GNU Affero General Public License, version 3, as published by
the Free Software Foundation. It is distributed in the hope that it will be
useful, but without any warranty. See [LICENSE](LICENSE) for the full text.

In short: you may use, change and share the code, but if you distribute a
modified version, or run one as a website for others, you must make its source
available under the same license.
