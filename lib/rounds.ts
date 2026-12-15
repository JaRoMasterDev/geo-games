"use client";

// Rounds as they are kept for a signed-in player: saving one when it ends,
// and reading them back as history, stats and leaderboards.

import { whenKnown } from "./account";
import type { BestStore } from "./best";
import type { GameId } from "./games";
import { GAME_BY_ID } from "./games";
import { easyStoreOf } from "./pictures";
import { ONLINE, supabase } from "./supabase";
import type { Scope } from "./training";

/** How a country went in a round. The same three as `Tier` in app/_components/MapView.tsx. */
type Tier = "first" | "later" | "missed";

/**
 * A board is what best results are kept by, too: a game, or the easy mode of
 * one that has it.
 */
export type Board = BestStore;

const EASY_SUFFIX = "-easy";

export function boardOf(game: GameId, easy: boolean): Board {
  return (easy ? easyStoreOf(game) : null) ?? game;
}

export function partsOf(board: Board): { game: GameId; easy: boolean } {
  return board.endsWith(EASY_SUFFIX)
    ? { game: board.slice(0, -EASY_SUFFIX.length) as GameId, easy: true }
    : { game: board as GameId, easy: false };
}

/** Every board there is, each game followed by its easy mode if it has one. */
export const BOARDS: readonly Board[] = (Object.keys(GAME_BY_ID) as GameId[]).flatMap((game) => {
  const easy = easyStoreOf(game);
  return easy ? [game, easy] : [game];
});

export function isBoard(value: unknown): value is Board {
  return BOARDS.includes(value as Board);
}

export function boardTitle(board: Board): string {
  const { game, easy } = partsOf(board);
  return easy ? `${GAME_BY_ID[game].title}, easy mode` : GAME_BY_ID[game].title;
}

export type Period = "week" | "month" | "all";

export const PERIODS: readonly { id: Period; label: string; words: string }[] = [
  { id: "week", label: "This week", words: "this week" },
  { id: "month", label: "This month", words: "this month" },
  { id: "all", label: "All time", words: "of all time" },
];

export function isPeriod(value: unknown): value is Period {
  return PERIODS.some((p) => p.id === value);
}

/** Address of the leaderboard of one game on one map. */
export function boardPath(board: Board, slug: string, period: Period = "week"): string {
  return `/leaderboards?game=${board}&map=${slug}&period=${period}`;
}

export type FinishedRound = {
  game: GameId;
  /** Easy mode of "Name the flag" or "Name the shape". */
  easy?: boolean;
  slug: string;
  scope: Scope;
  /** The countries the round asked. */
  order: readonly string[];
  /** How each went. One that is not in here was not guessed. */
  results: Readonly<Record<string, Tier>>;
  ms: number;
};

/**
 * What became of a finished round: nothing, because rounds like it are not
 * kept or nobody is signed in ("skipped"), or it was sent and is "saved", or
 * that "failed", or it was refused as one of too many in a short time
 * ("limited").
 */
export type Saved = "skipped" | "saved" | "failed" | "limited";

/** Whether a round of this scope is kept at all: practice rounds are not. */
export function isKept(scope: Scope): boolean {
  return scope !== "practice";
}

/** Saves a finished round for the player who is signed in. */
export async function recordRound(round: FinishedRound): Promise<Saved> {
  if (!ONLINE || !isKept(round.scope)) return "skipped";
  const ids = (tier: Tier) =>
    round.order.filter((id) => (round.results[id] ?? "missed") === tier);
  try {
    if ((await whenKnown()).status !== "in") return "skipped";
    const client = await supabase();
    const { error } = await client.rpc("submit_round", {
      p_game: round.game,
      p_easy: round.easy ?? false,
      p_map: round.slug,
      p_scope: round.scope,
      p_first: ids("first"),
      p_later: ids("later"),
      p_missed: ids("missed"),
      p_ms: Math.max(1, Math.round(round.ms)),
    });
    if (!error) return "saved";
    // What submit_round says when a player saves rounds faster than anyone plays them.
    return error.code === "54000" ? "limited" : "failed";
  } catch {
    return "failed";
  }
}

export type BoardRow = {
  rank: number;
  username: string;
  first: number;
  total: number;
  ms: number;
  playedAt: string;
  me: boolean;
};

export type BoardPage = {
  rows: BoardRow[];
  /** How many players are on the board in all. */
  players: number;
};

/**
 * The top of one leaderboard and, wherever they stand, the row of the player
 * who is signed in. Anyone may read it.
 */
export async function readBoard(
  board: Board,
  slug: string,
  period: Period,
  max = 50,
): Promise<BoardPage> {
  const { game, easy } = partsOf(board);
  const client = await supabase();
  const { data, error } = await client.rpc("leaderboard", {
    p_game: game,
    p_easy: easy,
    p_map: slug,
    p_period: period,
    p_max: max,
  });
  if (error) throw error;
  return {
    rows: data.map((row) => ({
      rank: row.rank,
      username: row.username,
      first: row.first,
      total: row.total,
      ms: row.ms,
      playedAt: row.played_at,
      me: row.me,
    })),
    players: data[0]?.players ?? 0,
  };
}

export type HistoryRow = {
  id: number;
  board: Board;
  slug: string;
  scope: string;
  first: number;
  total: number;
  ms: number;
  playedAt: string;
};

/** The signed-in player's rounds, newest first: `count` of them after the first `from`. */
export async function readHistory(from: number, count: number): Promise<HistoryRow[]> {
  const client = await supabase();
  const { data, error } = await client
    .from("rounds")
    .select("id, game, easy, map, scope, first, total, ms, played_at")
    .order("played_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, from + count - 1);
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    board: boardOf(row.game as GameId, row.easy),
    slug: row.map,
    scope: row.scope,
    first: row.first ?? 0,
    total: row.total ?? 0,
    ms: row.ms,
    playedAt: row.played_at,
  }));
}

/** The signed-in player's rounds of one game on one map, summed up. */
export type Totals = {
  board: Board;
  slug: string;
  /** Rounds of the whole map, and training rounds. */
  rounds: number;
  training: number;
  ms: number;
  /** Countries asked in all of them, and how many were got on the first try. */
  asked: number;
  first: number;
  /** The best round of the whole map, if one was played. */
  best: { first: number; total: number; ms: number } | null;
};

export async function readTotals(): Promise<Totals[]> {
  const client = await supabase();
  const { data, error } = await client.rpc("my_totals");
  if (error) throw error;
  return data.map((row) => ({
    board: boardOf(row.game as GameId, row.easy),
    slug: row.map,
    rounds: row.rounds,
    training: row.training,
    ms: row.ms,
    asked: row.asked,
    first: row.first,
    // The columns are empty where only training rounds were played.
    best:
      (row.best_first as number | null) === null
        ? null
        : { first: row.best_first, total: row.best_total, ms: row.best_ms },
  }));
}

/** How one country went for the signed-in player over all their rounds. */
export type CountryTally = {
  id: string;
  asked: number;
  first: number;
  later: number;
  missed: number;
};

export async function readCountries(): Promise<CountryTally[]> {
  const client = await supabase();
  const { data, error } = await client.rpc("my_countries");
  if (error) throw error;
  return data;
}
