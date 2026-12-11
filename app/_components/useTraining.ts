"use client";

// The player's training setting (lib/training.ts), kept in the browser.

import { useMemo, useSyncExternalStore } from "react";
import { parseTraining, type Training } from "@/lib/training";

const KEY = "geo-games.training.v1";
const EVENT = "geo-games:training";

/** The setting where the browser refuses to store it: it then lasts until the page is left. */
let unsaved: string | null = null;

function read(): string {
  if (unsaved !== null) return unsaved;
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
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

/** The player's setting, as it is now. Off during server render, and until they switch it on. */
export function useTraining(): Training {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  return useMemo(() => parseTraining(raw), [raw]);
}

export function writeTraining(training: Training): void {
  const raw = JSON.stringify(training);
  try {
    window.localStorage.setItem(KEY, raw);
    unsaved = null;
  } catch {
    unsaved = raw;
  }
  window.dispatchEvent(new Event(EVENT));
}

/**
 * How many countries a training round asks for as the setting is now, or
 * `null` while training is off. Whether that shortens a map is for `limitFor`
 * in lib/training.ts to say. Only in the browser.
 */
export function readLimit(): number | null {
  const training = parseTraining(read());
  return training.on ? training.count : null;
}
