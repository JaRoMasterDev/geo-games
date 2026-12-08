import { COUNTRY_BY_ID } from "@/lib/countries";
import Flag from "./Flag";
import { swatch } from "./mapClient";
import type { Tier } from "./MapView";

/** The ones to look at again come first. */
const RANK: Record<Tier, number> = { missed: 0, later: 1, first: 2 };

type Props = {
  /** Country ids in the order they were asked. */
  order: readonly string[];
  results: Readonly<Record<string, Tier>>;
};

/**
 * Every flag of a finished round with its country's name and how it went:
 * what the coloured-in map is to the map games.
 */
export default function FlagSheet({ order, results }: Props) {
  const sorted = order
    .filter((id) => results[id])
    .sort((a, b) => RANK[results[a]] - RANK[results[b]]);

  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto bg-sea p-3 sm:p-6">
      <ul className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-4 xl:grid-cols-6">
        {sorted.map((id) => {
          const country = COUNTRY_BY_ID.get(id);
          if (!country) return null;
          return (
            <li key={id} className="min-w-0">
              <Flag country={country} alt="" lazy className="block w-full border border-ink" />
              <p className="mt-1 flex items-center gap-1.5 text-xs sm:text-sm">
                <span
                  className="h-3 w-3 shrink-0 border border-ink"
                  style={swatch("var(--ink)", results[id])}
                />
                <span className="truncate" title={country.name}>
                  {country.name}
                </span>
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
