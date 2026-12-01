"use client";

import { useMemo, useSyncExternalStore } from "react";

export type Best = { first: number; total: number; ms: number };

const KEY = "geo-games.country-finder.best.v1";
const EVENT = "geo-games:best";

function read(): string {
  try {
    return window.localStorage.getItem(KEY) ?? "";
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

/** Best results per area slug, kept in localStorage. Empty during server render. */
export function useBestScores(): Record<string, Best> {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  return useMemo(() => parse(raw), [raw]);
}

export function isBetter(next: Best, prev: Best | undefined): boolean {
  if (!prev || prev.total !== next.total) return true;
  return next.first > prev.first || (next.first === prev.first && next.ms < prev.ms);
}

/** Stores the result if it beats the previous best. Returns whether it did. */
export function saveBest(slug: string, result: Best): boolean {
  const all = parse(read());
  if (!isBetter(result, all[slug])) return false;
  all[slug] = result;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all));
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
