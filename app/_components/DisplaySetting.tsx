"use client";

import { useId } from "react";
import { DISPLAYS } from "@/lib/display";
import TickBox from "./TickBox";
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
      className={`flex flex-wrap items-center gap-x-6 gap-y-2 text-sm ${disabled ? "text-muted" : ""}`}
    >
      <span id={`${id}-title`} className="font-semibold sm:w-28">
        Questions show
      </span>
      {DISPLAYS.map((d) => (
        <label
          key={d.id}
          className={`flex items-center gap-2 ${
            disabled ? "" : "cursor-pointer hover:underline hover:underline-offset-2"
          }`}
        >
          <TickBox
            type="radio"
            name={id}
            checked={d.id === display}
            disabled={disabled}
            onChange={() => writeDisplay(d.id)}
          />
          {d.label}
        </label>
      ))}
      <span id={`${id}-note`} className="text-muted sm:ml-auto">
        In Find it and Pick the shape. Remembered in this browser.
      </span>
    </div>
  );
}
