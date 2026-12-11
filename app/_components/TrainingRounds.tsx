"use client";

// What a game page plays under. The training setting can only be changed on
// a map list, and a game page left for the list stays in the document,
// hidden, with its round. So the page takes the setting as it is each time it
// is shown, and starts over when that is no longer what its round was dealt
// under. A change made in another tab does not touch a round in progress.

import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { limitFor } from "@/lib/training";
import { readLimit } from "./useTraining";

const Limit = createContext<number | null>(null);

/**
 * How many countries a round of the map has in the game this is called in,
 * or `null` for all of them: training is off, or the map is no larger than
 * the number it asks for.
 */
export function useRoundLimit(): number | null {
  return useContext(Limit);
}

/**
 * The limit for a map of `size` countries, as the setting was when it was
 * last looked at. It is looked at when asked for the first time and on
 * `refresh`, never in between.
 */
function shownLimit(size: number) {
  let limit: number | null | undefined;
  const look = () => limitFor(readLimit(), size);
  return {
    /** Looks again. Says whether the limit is another one than was rendered. */
    refresh() {
      // Not looked at yet: the page came from the server, rendered without a limit.
      const before = limit ?? null;
      limit = look();
      return limit !== before;
    },
    snapshot() {
      if (limit === undefined) limit = look();
      return limit;
    },
  };
}

/** The limit only changes on `refresh`, and whoever calls that renders again. */
function subscribeToNothing() {
  return () => {};
}

function noLimit() {
  return null;
}

/**
 * Around the game of one map with `size` countries: tells it its limit, and
 * starts it over when the limit has changed while the page was away. The key
 * makes everything inside new, so no game has to reset itself by hand.
 */
export default function TrainingRounds({ size, children }: { size: number; children: ReactNode }) {
  const [store] = useState(() => shownLimit(size));
  // Read this way the limit is there for the first render in the browser, and
  // a page that comes from the server starts without one, as it was rendered.
  const limit = useSyncExternalStore(subscribeToNothing, store.snapshot, noLimit);
  /** Only there to render again; the limit itself is read from the store. */
  const [, setLooks] = useState(0);

  // Runs before the page is painted: the first time, and each time the player
  // comes back to it. A round dealt under another limit is never seen. That
  // takes a render from inside the effect, which is otherwise to be avoided:
  // an effect that ran after the paint would show the old round for a frame.
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- see above
    if (store.refresh()) setLooks((count) => count + 1);
  }, [store]);

  return (
    <Limit key={limit ?? "map"} value={limit}>
      {children}
    </Limit>
  );
}
