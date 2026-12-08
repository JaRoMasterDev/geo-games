// Whether "Name the flag" is played in easy mode (four countries to choose
// from instead of typing). Remembered between visits.

const KEY = "geo-games.name-the-flag.easy.v1";

/** Only in the browser, and never while rendering. */
export function readEasy(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function writeEasy(easy: boolean): void {
  try {
    window.localStorage.setItem(KEY, easy ? "1" : "0");
  } catch {
    // Private windows may refuse; the choice then lasts until the page is left.
  }
}
