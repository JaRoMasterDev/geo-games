// Where the outline pictures of the shape games are.

import type { Country } from "./countries";

/** Bump when the outlines are drawn differently, so browsers drop their cached copies. */
const OUTLINE_VERSION = 1;

/** Address of a country's outline, drawn by lib/outlineSvg.ts and served by app/outline/[code]. */
export function outlineUrl(country: Country): string {
  return `/outline/${country.iso2.toLowerCase()}?v=${OUTLINE_VERSION}`;
}
