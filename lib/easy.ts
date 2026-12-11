// Whether the "name" game of a picture kind ("Name the flag", "Name the
// shape") is played in easy mode: four countries to choose from instead of
// typing. Remembered between visits, for each kind on its own.

import type { PictureKind } from "./pictures";

const KEYS: Record<PictureKind, string> = {
  flags: "geo-games.name-the-flag.easy.v1",
  shapes: "geo-games.name-the-shape.easy.v1",
};

/** Only in the browser, and never while rendering. */
export function readEasy(kind: PictureKind): boolean {
  try {
    return window.localStorage.getItem(KEYS[kind]) === "1";
  } catch {
    return false;
  }
}

export function writeEasy(kind: PictureKind, easy: boolean): void {
  try {
    window.localStorage.setItem(KEYS[kind], easy ? "1" : "0");
  } catch {
    // Private windows may refuse; the choice then lasts until the page is left.
  }
}
