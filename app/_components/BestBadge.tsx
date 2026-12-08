"use client";

import { formatTime, useBestScores } from "@/lib/best";
import type { GameId } from "@/lib/games";

/**
 * The player's best result on a map in one game, if they have one. For "Name
 * the flag" a result from easy mode is shown when there is no typed one yet.
 */
export default function BestBadge({ game, slug }: { game: GameId; slug: string }) {
  const typed = useBestScores(game)[slug];
  const easy = useBestScores(game === "flagname" ? "flagname-easy" : game)[slug];
  const best = typed ?? easy;
  if (!best) return null;
  const perfect = best.first === best.total;
  return (
    <p className="mt-1.5 text-sm tabular-nums">
      <span className={perfect ? "bg-ink px-1 text-paper" : undefined}>
        {typed || game !== "flagname" ? "Your best" : "Your best in easy mode"}: {best.first} of{" "}
        {best.total} in {formatTime(best.ms)}
      </span>
    </p>
  );
}
