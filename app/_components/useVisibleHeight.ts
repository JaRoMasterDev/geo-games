"use client";

import { useSyncExternalStore } from "react";

function subscribeToViewport(onChange: () => void) {
  const viewport = window.visualViewport;
  viewport?.addEventListener("resize", onChange);
  return () => viewport?.removeEventListener("resize", onChange);
}

function visibleHeight(): number | null {
  const viewport = window.visualViewport;
  // Zoomed in with two fingers, the visible part is small on purpose; leave the page alone then.
  if (!viewport || viewport.scale > 1.01) return null;
  return Math.round(viewport.height);
}

/**
 * Height of the part of the page that can be seen, in px, or `null` when it
 * is not known. On a phone this shrinks when the keyboard opens, which `dvh`
 * does not, so a screen sized by it keeps its flag above the keyboard.
 */
export function useVisibleHeight(): number | null {
  return useSyncExternalStore(subscribeToViewport, visibleHeight, () => null);
}
