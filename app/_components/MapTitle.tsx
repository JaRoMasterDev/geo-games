"use client";

import { useRoundLimit } from "./TrainingRounds";

/**
 * The map's name in a game's header, followed by the word "Training" while
 * the page deals training rounds.
 *
 * The word gives way to the name: the line wraps, and its second row is cut
 * off. So where both do not fit side by side, as on a phone with a long name,
 * the word drops out of sight and the name has the row to itself. A screen
 * reader still reads it.
 */
export default function MapTitle({ name }: { name: string }) {
  const training = useRoundLimit() !== null;
  return (
    // One row is as high as the header inside its bottom rule.
    <h1 className="flex min-w-0 flex-wrap content-start overflow-hidden px-3 font-semibold leading-[calc(2.75rem-1px)] sm:px-4">
      <span className="max-w-full truncate">{name}</span>
      {training && (
        <span className="ml-2 font-normal text-muted">
          <span className="sr-only">, </span>
          Training
        </span>
      )}
    </h1>
  );
}
