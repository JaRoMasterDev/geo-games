import { formatTime, type Best } from "@/lib/best";
import { COUNTRY_BY_ID } from "@/lib/countries";
import type { GameId } from "@/lib/games";
import type { Scope } from "@/lib/training";
import { swatch } from "./mapClient";
import type { Tier } from "./MapView";
import OtherGames from "./OtherGames";
import RoundSaved from "./RoundSaved";
import type { SaveState } from "./useRoundSaver";

const TIER_LABEL: Record<Tier, string> = {
  first: "First try",
  later: "Hints or extra tries",
  missed: "Not guessed",
};

type Props = {
  game: GameId;
  slug: string;
  areaName: string;
  /** Country ids in the order they were asked. */
  order: readonly string[];
  results: Readonly<Record<string, Tier>>;
  /** What the round covered. Only a round of the whole map counts for best results. */
  scope: Scope;
  /** Whether the page deals training rounds: then that is what playing again gives. */
  training: boolean;
  elapsed: number;
  newBest: boolean;
  best: Best | undefined;
  /** Whether the round was played in the easy mode of a game that has one. */
  easy?: boolean;
  /** What became of the round in the player's account. */
  saved: SaveState;
  colorOf: (id: string) => string;
  onPractice: (ids: string[]) => void;
  onReplay: () => void;
};

/** The panel beside the map once a one-country-at-a-time round is over. */
export default function RoundResults({
  game,
  slug,
  areaName,
  order,
  results,
  scope,
  training,
  elapsed,
  newBest,
  best,
  easy = false,
  saved,
  colorOf,
  onPractice,
  onReplay,
}: Props) {
  const firstTry = order.filter((id) => results[id] === "first").length;
  const toReview = order.filter((id) => results[id] && results[id] !== "first");

  return (
    <aside
      aria-labelledby="results-title"
      className="max-h-[58%] shrink-0 overflow-y-auto border-t border-ink p-4 lg:max-h-none lg:w-88 lg:border-l lg:border-t-0 lg:p-5"
    >
      <h2 id="results-title" className="font-stretch-condensed text-4xl font-extrabold leading-none">
        {firstTry} of {order.length} on the first try
      </h2>
      <p className="mt-2 text-sm tabular-nums text-muted">
        {areaName}
        {scope === "practice" && ", practice round"}
        {scope === "training" && ", training round"} · {formatTime(elapsed)}
      </p>
      {scope === "training" && (
        <p className="mt-1 text-sm text-muted">Not counted towards your best results.</p>
      )}
      {scope === "map" && (newBest || best) && (
        <p className="mt-1 text-sm tabular-nums">
          {newBest ? (
            <span className="bg-ink px-1 text-paper">Your best result on this map.</span>
          ) : (
            best && `Your best: ${best.first} of ${best.total} in ${formatTime(best.ms)}.`
          )}
        </p>
      )}
      <RoundSaved
        game={game}
        easy={easy}
        slug={slug}
        scope={scope}
        first={firstTry}
        ms={elapsed}
        state={saved}
      />

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-y border-line py-2 text-sm">
        {(["first", "later", "missed"] as const).map((tier) => (
          <li key={tier} className="flex items-center gap-2 tabular-nums">
            <span className="h-3 w-3 border border-ink" style={swatch("var(--ink)", tier)} />
            {TIER_LABEL[tier]} {order.filter((id) => results[id] === tier).length}
          </li>
        ))}
      </ul>

      {toReview.length > 0 && (
        <ul className="mt-3 text-sm">
          {toReview.map((id) => (
            <li key={id} className="flex items-center gap-2 py-0.5">
              <span
                className="h-3 w-3 shrink-0 border border-ink"
                style={swatch(colorOf(id), results[id])}
              />
              {COUNTRY_BY_ID.get(id)?.name}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 flex flex-col gap-2 text-sm font-semibold">
        {toReview.length > 0 && (
          <button
            type="button"
            onClick={() => onPractice(toReview)}
            className="h-11 border border-ink bg-ink px-4 text-left text-paper"
          >
            Practice {toReview.length === 1 ? "that one" : `those ${toReview.length}`} again
          </button>
        )}
        <button
          type="button"
          onClick={onReplay}
          className={`h-11 border border-ink px-4 text-left ${
            toReview.length > 0 ? "hover:bg-tint" : "bg-ink text-paper"
          }`}
        >
          {training ? "Play another training round" : "Play the whole map again"}
        </button>
        <OtherGames game={game} slug={slug} />
      </div>
    </aside>
  );
}
