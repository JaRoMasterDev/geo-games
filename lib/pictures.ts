// What the picture games are played with: the flags of a map's countries, or
// their outlines. Everything that differs between the two kinds is in the
// table here; the games themselves are the same.

import type { BestStore } from "./best";
import type { Country } from "./countries";
import { flagUrl, lookalikeOf } from "./flags";
import type { GameId, GameKind } from "./games";
import { outlineUrl } from "./outlines";
import { shuffled } from "./random";

export type PictureKind = Exclude<GameKind, "map">;

/** The two games of each kind: name the country of a picture, or pick the picture of a country. */
export type PictureMode = "name" | "pick";

export type PictureSet = {
  /** What one picture is called in a sentence. */
  noun: string;
  plural: string;
  /** What the "name" game asks for under a picture, and the name of its text field. */
  ask: string;
  askLabel: string;
  games: Record<PictureMode, GameId>;
  /**
   * Where the "name" game keeps its best results in easy mode, so an easy
   * result never replaces a typed one.
   */
  easyStore: BestStore;
  url: (country: Country) => string;
  /** Size the pictures are drawn at, in px. All pictures of a kind have the same proportions. */
  width: number;
  height: number;
  /**
   * Whether the pictures are drawn in the page's ink on nothing, to be turned
   * to the dark scheme's ink by the page.
   */
  inked: boolean;
  /** The id of the country whose picture cannot be told from this one's, if there is one. */
  twinOf: (id: string) => string | null;
};

export const PICTURES: Record<PictureKind, PictureSet> = {
  flags: {
    noun: "flag",
    plural: "flags",
    ask: "Type the country this flag belongs to.",
    askLabel: "Country this flag belongs to",
    games: { name: "flagname", pick: "flagpick" },
    easyStore: "flagname-easy",
    url: flagUrl,
    width: 640,
    height: 480,
    inked: false,
    twinOf: lookalikeOf,
  },
  shapes: {
    noun: "shape",
    plural: "shapes",
    ask: "Type the country that has this shape.",
    askLabel: "Country that has this shape",
    games: { name: "shapename", pick: "shapepick" },
    easyStore: "shapename-easy",
    url: outlineUrl,
    width: 480,
    height: 480,
    inked: true,
    // No two countries have the same outline.
    twinOf: () => null,
  },
};

/** Where a game keeps its easy-mode results, if it has an easy mode. */
export function easyStoreOf(game: GameId): BestStore | null {
  for (const set of Object.values(PICTURES)) {
    if (set.games.name === game) return set.easyStore;
  }
  return null;
}

/** How many options a question offers, the right one included. */
const OPTION_COUNT = 4;

/**
 * The options for one country, as shuffled ids: the country and three others
 * from `pool`. On a map of several regions two of the others come from the
 * country's own region, so the choice is not given away by geography. Two
 * pictures that look the same never appear together.
 */
export function dealOptions(
  target: Country,
  pool: readonly Country[],
  twinOf: PictureSet["twinOf"],
): string[] {
  const others = shuffled(pool.filter((c) => c.id !== target.id));
  const near = others.filter((c) => c.region === target.region);
  const far = others.filter((c) => c.region !== target.region);
  const candidates =
    far.length > 0 ? [...near.slice(0, 2), far[0], ...near.slice(2), ...far.slice(1)] : near;

  const chosen = [target];
  for (const candidate of candidates) {
    if (chosen.length === OPTION_COUNT) break;
    if (chosen.some((c) => twinOf(c.id) === candidate.id)) continue;
    chosen.push(candidate);
  }
  return shuffled(chosen.map((c) => c.id));
}

const preloads = new Map<string, Promise<void>>();

function preload(url: string): Promise<void> {
  let pending = preloads.get(url);
  if (!pending) {
    pending = new Promise<void>((resolve) => {
      const image = new Image();
      image.onload = () => resolve();
      image.onerror = () => {
        // Let a later question try again.
        preloads.delete(url);
        resolve();
      };
      image.src = url;
    });
    preloads.set(url, pending);
  }
  return pending;
}

/**
 * Fetches pictures ahead of the question that shows them. Settles when they
 * are in, when one fails, or after `timeout` ms: a slow picture should hold a
 * game up only briefly. Browser only.
 */
export function preloadPictures(
  kind: PictureKind,
  countries: readonly Country[],
  timeout = 3000,
): Promise<void> {
  const { url } = PICTURES[kind];
  const all = Promise.all(countries.map((c) => preload(url(c)))).then(() => undefined);
  return Promise.race([all, new Promise<void>((resolve) => setTimeout(resolve, timeout))]);
}
