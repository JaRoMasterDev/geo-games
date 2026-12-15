"use client";

import Link from "next/link";
import { useAccount } from "@/lib/account";
import { formatTime } from "@/lib/best";
import type { TopRow } from "@/lib/boardTop";
import { GAME_BY_ID, type GameId } from "@/lib/games";
import { boardPath } from "@/lib/rounds";

const LINK = "text-ink underline underline-offset-2 hover:no-underline";

type Props = {
  game: GameId;
  slug: string;
  /** "all" when nobody has finished the map this week: then the rows are of all time. */
  period: "week" | "all";
  rows: TopRow[];
  className?: string;
};

/**
 * What BoardNote.tsx shows: the rows it read, and under them the way to the
 * whole leaderboard, worded for who is looking. Somebody who is not signed in
 * reads what signing in would get them, and a player finds their own row
 * marked: with a word, not in ink as on the leaderboard itself, for this is a
 * note in the margin.
 */
export default function BoardNoteList({ game, slug, period, rows, className = "" }: Props) {
  const account = useAccount();
  const me = account.status === "in" ? account.username : null;
  const board = boardPath(game, slug, period);

  return (
    <div className={`text-sm ${className}`}>
      <h3 className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-semibold">
          {rows.length === 0
            ? "Leaderboard"
            : period === "week"
              ? "Best this week"
              : "Best of all time"}
        </span>
        <span className="text-muted">{GAME_BY_ID[game].title}</span>
      </h3>

      {rows.length > 0 && (
        <ol className="mt-1.5 border-t border-line tabular-nums">
          {rows.map((row) => {
            const mine = row.username === me;
            return (
              <li key={row.username} className="flex gap-x-2 border-b border-line py-1">
                <span className="w-3 shrink-0">{row.rank}</span>
                {/* Side by side under the map, the result under the name in the margin. */}
                <span className="flex min-w-0 flex-1 justify-between gap-x-3 lg:block">
                  <span className="block truncate font-semibold">
                    {row.username}
                    {mine && <span className="font-normal"> (you)</span>}
                  </span>
                  <span className="block whitespace-nowrap">
                    {row.first} of {row.total} in {formatTime(row.ms)}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <p className="mt-1.5 text-muted">
        {period === "all" &&
          (rows.length === 0
            ? "Nobody has finished this map yet: first place is open. "
            : "Nobody has finished this map this week: first place is open. ")}
        {account.status === "in" ? (
          account.username === null ? (
            <>
              <Link href="/account" className={LINK}>
                Choose a username
              </Link>{" "}
              to appear on the{" "}
              <Link href={board} className={LINK}>
                leaderboard
              </Link>
              .
            </>
          ) : (
            <Link href={board} className={LINK}>
              Whole leaderboard
            </Link>
          )
        ) : (
          // Until it is known who is looking, the sentence keeps its place and
          // says nothing: most who come are not signed in, and for them the
          // page must not move when it appears.
          <span className={account.status === "out" ? undefined : "invisible"}>
            <Link href="/account" className={LINK}>
              Sign in
            </Link>{" "}
            to appear on the{" "}
            <Link href={board} className={LINK}>
              leaderboard
            </Link>{" "}
            and keep stats of your rounds.
          </span>
        )}
      </p>
    </div>
  );
}
