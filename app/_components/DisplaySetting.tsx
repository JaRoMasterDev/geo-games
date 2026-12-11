"use client";

import { useId } from "react";
import { DISPLAYS } from "@/lib/display";
import { useDisplay, writeDisplay } from "./useDisplay";

/**
 * The choice of how questions show their country: a line of boxes to tick, as
 * on a form, so that it is not taken for another row of the game menu above
 * it. It is on the map list of every game, so the maps stay where they are
 * when the game is changed. For a game it does not apply to it is `disabled`:
 * greyed out, and the boxes cannot be ticked.
 */
export default function DisplaySetting({ disabled = false }: { disabled?: boolean }) {
  const display = useDisplay();
  // The map list left behind stays in the page, hidden, with a line of its
  // own. Boxes of one name would be one group with the boxes there, and
  // ticking one here would untick it again. So each line has its own name.
  const id = useId();
  return (
    <div
      role="radiogroup"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-note`}
      aria-disabled={disabled || undefined}
      className={`mb-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm ${disabled ? "text-muted" : ""}`}
    >
      <span id={`${id}-title`} className="font-semibold">
        Questions show
      </span>
      {DISPLAYS.map((d) => (
        <label
          key={d.id}
          className={`flex items-center gap-2 ${
            disabled ? "" : "cursor-pointer hover:underline hover:underline-offset-2"
          }`}
        >
          <span className="relative block h-4 w-4 shrink-0">
            <input
              type="radio"
              name={id}
              checked={d.id === display}
              disabled={disabled}
              onChange={() => writeDisplay(d.id)}
              className="peer block h-full w-full appearance-none border border-ink bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink enabled:cursor-pointer disabled:border-line"
            />
            {/* The tick in the box that is chosen, drawn in the page's ink. */}
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 hidden fill-none stroke-current stroke-2 peer-checked:block"
            >
              <path d="M3.5 8.5l3 3.5 6-8.5" />
            </svg>
          </span>
          {d.label}
        </label>
      ))}
      <span id={`${id}-note`} className="text-muted sm:ml-auto">
        In Find it and Pick the shape. Remembered in this browser.
      </span>
    </div>
  );
}
