// Where the flag pictures are, and which flags look the same.

import type { Country } from "./countries";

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
