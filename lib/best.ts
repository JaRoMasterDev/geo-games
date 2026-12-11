"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { GameId } from "./games";

/**
 * A result on one map. `first` is what counts as the score: countries got on
 * the first try in the one-at-a-time games, countries named in "Name them all".
 */
export type Best = { first: number; total: number; ms: number };

/**
 * Where a result is kept: one store per game, and one more for each of "Name
 * the flag" and "Name the shape" played in easy mode, so an easy result never
 * replaces a typed one. lib/pictures.ts says which game has which.
 */
export type BestStore = GameId | "flagname-easy" | "shapename-easy";

const KEYS: Record<BestStore, string> = {
  find: "geo-games.country-finder.best.v1",
  nameit: "geo-games.name-it.best.v1",
  name: "geo-games.name-them-all.best.v1",
  flagname: "geo-games.name-the-flag.best.v1",
  flagpick: "geo-games.pick-the-flag.best.v1",
  "flagname-easy": "geo-games.name-the-flag.easy.best.v1",
  shapename: "geo-games.name-the-shape.best.v1",
  shapepick: "geo-games.pick-the-shape.best.v1",
  "shapename-easy": "geo-games.name-the-shape.easy.best.v1",
};
const EVENT = "geo-games:best";

function read(game: BestStore): string {
  try {
    return window.localStorage.getItem(KEYS[game]) ?? "";
  } catch {
    return "";
  }
}

function parse(raw: string): Record<string, Best> {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

/** Best results of one game per area slug, kept in localStorage. Empty during server render. */
export function useBestScores(game: BestStore): Record<string, Best> {
  const snapshot = useCallback(() => read(game), [game]);
  const raw = useSyncExternalStore(subscribe, snapshot, () => "");
  return useMemo(() => parse(raw), [raw]);
}

export function isBetter(next: Best, prev: Best | undefined): boolean {
  if (!prev || prev.total !== next.total) return true;
  return next.first > prev.first || (next.first === prev.first && next.ms < prev.ms);
}

/** Stores the result if it beats the previous best. Returns whether it did. */
export function saveBest(game: BestStore, slug: string, result: Best): boolean {
  const all = parse(read(game));
  if (!isBetter(result, all[slug])) return false;
  all[slug] = result;
  try {
    window.localStorage.setItem(KEYS[game], JSON.stringify(all));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(EVENT));
  return true;
}

export function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
