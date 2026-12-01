import { swatch } from "./mapClient";
import type { Tier } from "./MapView";

type Props = {
  /** Country ids in the order they are asked. */
  order: readonly string[];
  results: Readonly<Record<string, Tier>>;
  /** Index of the country being asked, or `null` when none is. */
  current: number | null;
  colorOf: (id: string) => string;
};

/** One cell per country, marked the way it was answered. */
export default function ProgressStrip({ order, results, current, colorOf }: Props) {
  return (
    <ol
      aria-hidden="true"
      className={`mt-2 flex h-2 border border-ink ${order.length <= 60 ? "gap-px bg-ink" : ""}`}
    >
      {order.map((id, i) => {
        const tier = results[id];
        return (
          <li
            key={id}
            className={`flex-1 ${tier ? "" : i === current ? "bg-ink" : "bg-paper"}`}
            style={tier ? swatch(colorOf(id), tier) : undefined}
          />
        );
      })}
    </ol>
  );
}
