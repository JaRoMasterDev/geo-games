import Link from "next/link";
import { AREAS, COUNTRIES, GROUPS, countriesOf, type Area } from "@/lib/countries";
import { hasDisplay } from "@/lib/display";
import { GAMES, GAME_BY_ID, type GameId, type GameKind } from "@/lib/games";
import { SOURCE_URL } from "@/lib/site";
import AccountLine from "./AccountLine";
import BestBadge from "./BestBadge";
import BoardNote from "./BoardNote";
import DisplaySetting from "./DisplaySetting";
import { LegalLinks } from "./Legal";
import TrainingSetting from "./TrainingSetting";

/** The three kinds of game, as the menu groups them. */
const GAME_GROUPS: { kind: GameKind; name: string; note: string }[] = [
  { kind: "map", name: "Map games", note: "Played on a blank map." },
  { kind: "flags", name: "Flag games", note: "Played with the countries’ flags." },
  { kind: "shapes", name: "Shape games", note: "Played with the countries’ outlines." },
];

/** Bump when the thumbnails are drawn differently, so browsers drop their cached copies. */
const THUMB_VERSION = 4;

function Plate({ area, game, wide = false }: { area: Area; game: GameId; wide?: boolean }) {
  const count = countriesOf(area).length;
  return (
    <li className="border border-ink">
      <Link
        href={`${GAME_BY_ID[game].playPath}/${area.slug}`}
        className="group flex h-full flex-col focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-ink"
      >
        <div className={`overflow-hidden border-b border-ink bg-sea ${wide ? "aspect-[2/1]" : "aspect-[16/10]"}`}>
          {/*
            Prerendered SVGs, one per colour scheme, chosen here because Safari
            ignores a colour-scheme query inside an SVG image. next/image has
            nothing to optimise in an SVG.
          */}
          <picture className="block h-full">
            <source
              media="(prefers-color-scheme: dark)"
              srcSet={`/thumb/${area.slug}/dark?v=${THUMB_VERSION}`}
            />
            <img
              src={`/thumb/${area.slug}/light?v=${THUMB_VERSION}`}
              alt=""
              width={320}
              height={200}
              loading={wide ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-full object-cover"
            />
          </picture>
        </div>
        <div className="flex-1 px-3 py-2.5 group-hover:bg-ink group-hover:text-paper">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-semibold">{area.name}</h3>
            <span className="shrink-0 text-sm tabular-nums">{count}</span>
          </div>
          <p className="text-sm text-muted group-hover:text-paper">{area.blurb}</p>
          <BestBadge game={game} slug={area.slug} />
        </div>
      </Link>
    </li>
  );
}

/** The front page: pick a game, then one of the maps to play it on. */
export default function MapIndex({ game }: { game: GameId }) {
  const sections = GROUPS.map((group) => {
    const areas = AREAS.filter((a) => a.group === group.id);
    const regions = new Set(areas.flatMap((a) => a.regions));
    return {
      ...group,
      areas,
      countries: COUNTRIES.filter((c) => regions.has(c.region)).length,
    };
  });
  // The whole world leads; the continents follow.
  sections.sort((a, b) => Number(b.id === "world") - Number(a.id === "world"));

  return (
    <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-16 sm:px-8">
      <AccountLine />
      <header className="grid gap-x-10 gap-y-4 py-8 sm:py-12 lg:grid-cols-[1fr_22rem] lg:items-end">
        <h1 className="font-stretch-extra-condensed text-7xl font-black leading-[0.85] sm:text-9xl">
          Country
          <br />
          Finder
        </h1>
        <p className="max-w-md text-lg leading-snug">
          {COUNTRIES.length} countries on {AREAS.length} maps, and seven ways to learn them: three
          on the map, two with their flags and two with their shapes. Start with a region of
          five and work up to the whole world.
        </p>
      </header>

      {/*
        The games in three groups, each under its own heading. On a wide
        screen the three map games run across the page, and the flag games and
        the shape games, two each, sit side by side under them.
      */}
      <nav aria-label="Game" className="mb-4 grid gap-x-8 gap-y-6 lg:grid-cols-2">
        {GAME_GROUPS.map((group) => (
          <div
            key={group.kind}
            // A column, so the boxes of two groups side by side end on the same line.
            className={`flex flex-col ${group.kind === "map" ? "lg:col-span-2" : ""}`}
          >
            <h2 className="flex flex-wrap items-baseline gap-x-3 border-t-2 border-ink pb-2 pt-2">
              <span className="font-stretch-condensed text-2xl font-extrabold leading-none">
                {group.name}
              </span>
              <span className="text-sm text-muted">{group.note}</span>
            </h2>
            <div
              className={`grid flex-1 gap-px border border-ink bg-ink ${
                group.kind === "map" ? "sm:grid-cols-3" : "sm:grid-cols-2"
              }`}
            >
              {GAMES.filter((g) => g.kind === group.kind).map((g) => {
                const active = g.id === game;
                return (
                  <Link
                    key={g.id}
                    href={g.indexPath}
                    aria-current={active ? "page" : undefined}
                    className={`px-4 py-3 ${active ? "bg-ink text-paper" : "bg-paper hover:bg-tint"}`}
                  >
                    <span className="block font-stretch-condensed text-2xl font-extrabold leading-tight">
                      {g.title}
                    </span>
                    <span className="block text-sm">{g.summary}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* What holds for every map below: two lines of one form. */}
      <div className="mb-10 grid gap-y-3">
        <DisplaySetting disabled={!hasDisplay(game)} />
        <TrainingSetting />
      </div>

      {sections.map((section) => (
        <section
          key={section.id}
          aria-labelledby={`group-${section.id}`}
          // The world has a note in its margin, under the heading. Two rows,
          // so the heading keeps its height beside the taller map.
          className={`grid border-t-2 border-ink lg:grid-cols-[15rem_1fr] ${
            section.id === "world" ? "lg:grid-rows-[auto_1fr]" : ""
          }`}
        >
          <div className="py-4 lg:pr-6">
            <h2
              id={`group-${section.id}`}
              className="font-stretch-condensed text-3xl font-extrabold leading-none"
            >
              {section.name}
            </h2>
            <p className="mt-1.5 text-sm tabular-nums text-muted">
              {section.countries} countries, {section.areas.length}{" "}
              {section.areas.length === 1 ? "map" : "maps"}
            </p>
          </div>
          <ul
            className={`mb-10 grid gap-4 sm:gap-5 lg:mt-4 ${
              section.id === "world"
                ? "max-w-3xl grid-cols-1 lg:col-start-2 lg:row-span-2 lg:row-start-1"
                : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
            }`}
          >
            {section.areas.map((area) => (
              <Plate key={area.slug} area={area} game={game} wide={section.id === "world"} />
            ))}
          </ul>
          {/*
            Who leads on the map of the whole world in this game: in the
            margin on a wide screen, under the map on a narrow one, where it
            moves up into the space the map leaves below itself.
          */}
          {section.id === "world" && (
            <BoardNote
              game={game}
              slug={section.areas[0].slug}
              className="-mt-6 mb-10 lg:col-start-1 lg:row-start-2 lg:mt-0 lg:pr-6"
            />
          )}
        </section>
      ))}

      <footer className="border-t-2 border-ink pt-4 text-sm text-muted">
        Map data from Natural Earth, public domain. Flags from flag-icons, MIT license. Regions
        follow the United Nations geoscheme.
        Free software under the AGPL 3.0;{" "}
        <a href={SOURCE_URL} className="text-ink underline underline-offset-2 hover:no-underline">
          source code on GitHub
        </a>
        .
        <span className="mt-2 block empty:hidden">
          <LegalLinks />
        </span>
      </footer>
    </main>
  );
}
