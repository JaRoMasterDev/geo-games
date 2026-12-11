"use client";

// The player's choice of how questions show their country (lib/display.ts),
// kept in the browser. app/_components/useAsked.ts says what it comes to for
// one question of a game.

import { useSyncExternalStore } from "react";
import { isDisplay, type Display } from "@/lib/display";

const KEY = "geo-games.display.v1";
const EVENT = "geo-games:display";

/** The choice where the browser refuses to store it: it then lasts until the page is left. */
let unsaved: Display | null = null;

function read(): Display {
  if (unsaved) return unsaved;
  try {
    const stored = window.localStorage.getItem(KEY);
    return isDisplay(stored) ? stored : "names";
  } catch {
    return "names";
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

/** The player's choice. Names during server render, and until they choose. */
export function useDisplay(): Display {
  return useSyncExternalStore(subscribe, read, () => "names");
}

export function writeDisplay(display: Display): void {
  try {
    window.localStorage.setItem(KEY, display);
    unsaved = null;
  } catch {
    unsaved = display;
  }
  window.dispatchEvent(new Event(EVENT));
}
