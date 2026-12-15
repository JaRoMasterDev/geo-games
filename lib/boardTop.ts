// The top of a leaderboard as the site's own server reads it, for what is
// shown to a visitor who did not ask for a leaderboard: the best of the week
// on the front page, and where a round just played would stand. Such a
// visitor's browser asks nothing of the database (the privacy notice says
// so), so the server asks, for nobody in particular, and keeps the answer for
// a few minutes. The leaderboards page reads its boards itself (lib/rounds.ts).

import { cacheLife } from "next/cache";
import { GAMES, type GameId } from "./games";
import { easyStoreOf } from "./pictures";
import { ONLINE, publicClient } from "./supabase";

export type TopRow = { rank: number; username: string; first: number; total: number; ms: number };

export type BoardTop = {
  rows: TopRow[];
  /** How many players are on the board in all. */
  players: number;
};

/**
 * What the site's server tells a browser about a board, for working out
 * where a round would stand on it: every row's first tries and time, the
 * best first, and no names.
 */
export type BoardMarks = { players: number; marks: [first: number, ms: number][] };

/** How long the database may take to answer before the page goes without. */
const TIMEOUT = 5000;

/** The game and mode a board's name stands for, or `null` if it names none. */
export function boardParts(board: string): { game: GameId; easy: boolean } | null {
  for (const { id } of GAMES) {
    if (id === board) return { game: id, easy: false };
    if (easyStoreOf(id) === board) return { game: id, easy: true };
  }
  return null;
}

/**
 * The best `max` players of one game on one map, this week or of all time.
 * `null` on a site without accounts, and when the database did not answer:
 * then whatever would show it is left out.
 */
export async function topOfBoard(
  game: GameId,
  easy: boolean,
  slug: string,
  period: "week" | "all",
  max: number,
): Promise<BoardTop | null> {
  "use cache";
  // Read again every five minutes while somebody is looking, and never shown
  // more than an hour old: a new week's board is not last week's for long.
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  if (!ONLINE) return null;
  try {
    const client = await publicClient();
    const { data, error } = await client
      .rpc("leaderboard", {
        p_game: game,
        p_easy: easy,
        p_map: slug,
        p_period: period,
        p_max: max,
      })
      .abortSignal(AbortSignal.timeout(TIMEOUT));
    if (error) return null;
    return {
      rows: data.map((row) => ({
        rank: row.rank,
        username: row.username,
        first: row.first,
        total: row.total,
        ms: row.ms,
      })),
      players: data[0]?.players ?? 0,
    };
  } catch {
    return null;
  }
}
