// Flag pictures and the four options a flag question offers.

import type { Country } from "./countries";
import { shuffled } from "./random";

/** Bump when the flag pictures change, so browsers drop their cached copies. */
const FLAG_VERSION = 1;

/** Address of a country's flag, served by app/flag/[code]. */
export function flagUrl(country: Country): string {
  return `/flag/${country.iso2.toLowerCase()}?v=${FLAG_VERSION}`;
}

/**
 * Flags that cannot be told apart at the size they are shown, by country id:
 * Indonesia and Monaco, Chad and Romania. They differ only in a shade of red
 * or blue.
 */
const LOOKALIKES: readonly (readonly [string, string])[] = [
  ["360", "492"],
  ["148", "642"],
];

const TWIN: ReadonlyMap<string, string> = new Map(
  LOOKALIKES.flatMap(([a, b]) => [
    [a, b],
    [b, a],
  ]),
);

/** The id of the country whose flag looks the same, if there is one. */
export function lookalikeOf(id: string): string | null {
  return TWIN.get(id) ?? null;
}

/** How many options a question offers, the right one included. */
const OPTION_COUNT = 4;

/**
 * The options for one country, as shuffled ids: the country and three others
 * from `pool`. On a map of several regions two of the others come from the
 * country's own region, so the choice is not given away by geography. Two
 * flags that look the same never appear together.
 */
export function dealOptions(target: Country, pool: readonly Country[]): string[] {
  const others = shuffled(pool.filter((c) => c.id !== target.id));
  const near = others.filter((c) => c.region === target.region);
  const far = others.filter((c) => c.region !== target.region);
  const candidates =
    far.length > 0 ? [...near.slice(0, 2), far[0], ...near.slice(2), ...far.slice(1)] : near;

  const chosen = [target];
  for (const candidate of candidates) {
    if (chosen.length === OPTION_COUNT) break;
    if (chosen.some((c) => TWIN.get(c.id) === candidate.id)) continue;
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
 * Fetches flag pictures ahead of the question that shows them. Settles when
 * they are in, when one fails, or after `timeout` ms: a slow picture should
 * hold a game up only briefly. Browser only.
 */
export function preloadFlags(countries: readonly Country[], timeout = 3000): Promise<void> {
  const all = Promise.all(countries.map((c) => preload(flagUrl(c)))).then(() => undefined);
  return Promise.race([all, new Promise<void>((resolve) => setTimeout(resolve, timeout))]);
}
