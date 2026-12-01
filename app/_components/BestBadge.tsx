"use client";

import { formatTime, useBestScores } from "@/lib/best";
import type { GameId } from "@/lib/games";

/** The player's best result on a map in one game, if they have one. */
export default function BestBadge({ game, slug }: { game: GameId; slug: string }) {
  const best = useBestScores(game)[slug];
  if (!best) return null;
  const perfect = best.first === best.total;
  return (
    <p className="mt-1.5 text-sm tabular-nums">
      <span className={perfect ? "bg-ink px-1 text-paper" : undefined}>
        Your best: {best.first} of {best.total} in {formatTime(best.ms)}
      </span>
    </p>
  );
}
