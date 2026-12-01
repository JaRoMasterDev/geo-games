"use client";

import { formatTime, useBestScores } from "@/lib/best";

/** The player's best result for an area, if they have one. */
export default function BestBadge({ slug }: { slug: string }) {
  const best = useBestScores()[slug];
  if (!best) return null;
  const perfect = best.first === best.total;
  return (
    <p className="mt-1.5 text-sm tabular-nums">
      <span className={perfect ? "bg-mark px-1 text-mark-ink" : undefined}>
        Your best: {best.first} of {best.total} in {formatTime(best.ms)}
      </span>
    </p>
  );
}
