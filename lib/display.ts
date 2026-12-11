// How a question shows the country it asks for: by its name, by its name and
// its flag, or by its flag alone. One choice for every game it applies to and
// every map. app/_components/useDisplay.ts remembers it.

import type { GameId } from "./games";

export type Display = "names" | "both" | "flags";

/** The choices in the order they are offered. */
export const DISPLAYS: readonly { id: Display; label: string }[] = [
  { id: "names", label: "Names" },
  { id: "both", label: "Names and flags" },
  { id: "flags", label: "Flags" },
];

export function isDisplay(value: unknown): value is Display {
  return DISPLAYS.some((d) => d.id === value);
}

/**
 * The games the choice applies to: those whose question names a country and
 * whose answer is neither a name nor a flag. Anywhere else a flag would
 * replace the answer or give it away.
 */
const DISPLAY_GAMES: ReadonlySet<GameId> = new Set(["find", "shapepick"]);

export function hasDisplay(game: GameId): boolean {
  return DISPLAY_GAMES.has(game);
}
