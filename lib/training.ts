// Training: a round of a map asks only so many of its countries, picked at
// random, and its result is not kept as a best result. One setting for every
// game and every map. app/_components/useTraining.ts remembers it, and
// app/_components/TrainingRounds.tsx says what a game page plays under.

import { COUNTRIES } from "./countries";
import { shuffled } from "./random";

export type Training = {
  on: boolean;
  /** How many countries a round has while training is on. */
  count: number;
};

export const TRAINING_DEFAULT: Training = { on: false, count: 20 };

/** The most a round can have: every country there is. */
export const TRAINING_MAX = COUNTRIES.length;

/** A count brought into what a round can have: a whole number from 1 to `TRAINING_MAX`. */
export function clampCount(count: number): number {
  return Math.min(Math.max(Math.round(count), 1), TRAINING_MAX);
}

/** Reads a setting as it is stored. Anything else gives the default. */
export function parseTraining(raw: string): Training {
  if (!raw) return TRAINING_DEFAULT;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return TRAINING_DEFAULT;
    const { on, count } = value as Record<string, unknown>;
    if (typeof on !== "boolean" || typeof count !== "number" || !Number.isFinite(count)) {
      return TRAINING_DEFAULT;
    }
    return { on, count: clampCount(count) };
  } catch {
    return TRAINING_DEFAULT;
  }
}

/**
 * What a round covers: the whole map, a training round of some of its
 * countries, or a practice round of the ones that went wrong in the round
 * before. Only a round of the whole map counts for best results.
 */
export type Scope = "map" | "training" | "practice";

/**
 * The limit as it applies to a map of `size` countries: `null` when training
 * is off, and also when the map has no more countries than the limit. Such a
 * map is played whole, and that counts as it always does.
 */
export function limitFor(limit: number | null, size: number): number | null {
  return limit !== null && limit < size ? limit : null;
}

/**
 * What a new round of a map asks, out of `all` its countries, and what that
 * round is: all of them, or `limit` of them picked at random when the limit
 * applies to the map. The ones picked come in the order they have in `all`.
 */
export function dealMap<T>(
  all: readonly T[],
  limit: number | null,
): { asked: T[]; scope: Scope } {
  const applied = limitFor(limit, all.length);
  if (applied === null) return { asked: [...all], scope: "map" };
  const picked = new Set(shuffled(all).slice(0, applied));
  return { asked: all.filter((item) => picked.has(item)), scope: "training" };
}
