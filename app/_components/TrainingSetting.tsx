"use client";

import { useId, useLayoutEffect, useState } from "react";
import { clampCount } from "@/lib/training";
import TickBox from "./TickBox";
import { useTraining, writeTraining } from "./useTraining";

/**
 * The training setting: a box to tick and a blank for the number, as on a
 * form. It is on the map list of every game, under the choice of what
 * questions show, and applies to all of them.
 */
export default function TrainingSetting() {
  const training = useTraining();
  // The map list left behind stays in the page, hidden, with a line of its
  // own, so the ids here cannot be fixed ones.
  const id = useId();
  /**
   * What is being typed into the blank, or `null` while nobody is typing
   * there: then it shows the number that is stored.
   */
  const [draft, setDraft] = useState<string | null>(null);

  // A list that is left while the blank is still being typed in is hidden,
  // not gone, and may not be told that the blank lost the focus. What was
  // typed must not be there when the list is shown again.
  useLayoutEffect(() => () => setDraft(null), []);

  function type(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 3);
    setDraft(digits);
    // Every number is taken as it is typed, and filling in the blank ticks
    // the box: the tick shows at once, so it can be taken out again. Nothing
    // is taken while the blank is empty or says 0, and the last number stays.
    const count = Number(digits);
    if (count >= 1) writeTraining({ on: true, count: clampCount(count) });
  }

  return (
    <div
      role="group"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-note`}
      className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm"
    >
      <span id={`${id}-title`} className="font-semibold sm:w-28">
        Training
      </span>
      <span className="flex items-center gap-2">
        <label className="flex cursor-pointer items-center gap-2 hover:underline hover:underline-offset-2">
          {/* Named by the whole sentence, number included: "Limit a round to 20 countries". */}
          <TickBox
            type="checkbox"
            checked={training.on}
            aria-labelledby={`${id}-words ${id}-count ${id}-unit`}
            onChange={(event) => writeTraining({ ...training, on: event.target.checked })}
          />
          <span id={`${id}-words`}>Limit a round to</span>
        </label>
        <input
          id={`${id}-count`}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label="Countries in a training round"
          value={draft ?? String(training.count)}
          onChange={(event) => type(event.target.value)}
          onFocus={(event) => event.currentTarget.select()}
          onBlur={() => setDraft(null)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          className={`h-6 w-10 border-b-2 border-ink bg-transparent text-center font-semibold tabular-nums outline-none focus:text-ink focus:shadow-[0_2px_0_0_var(--ink)] ${
            training.on ? "" : "text-muted"
          }`}
        />
        <span id={`${id}-unit`}>countries</span>
      </span>
      <span id={`${id}-note`} className="text-muted sm:ml-auto">
        On maps with more countries, in every game. Picked at random, not counted for best results.
      </span>
    </div>
  );
}
