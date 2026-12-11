import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"input">, "type" | "className"> & {
  /** One of several to choose from, or one to tick on its own. */
  type: "radio" | "checkbox";
};

/**
 * A box to tick, as on a printed form: square, and the tick drawn in the
 * page's ink. Everything else is passed on to the input inside.
 */
export default function TickBox(props: Props) {
  return (
    <span className="relative block h-4 w-4 shrink-0">
      <input
        {...props}
        className="peer block h-full w-full appearance-none border border-ink bg-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink enabled:cursor-pointer disabled:border-line"
      />
      {/* The tick in a box that is chosen. */}
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden fill-none stroke-current stroke-2 peer-checked:block"
      >
        <path d="M3.5 8.5l3 3.5 6-8.5" />
      </svg>
    </span>
  );
}
