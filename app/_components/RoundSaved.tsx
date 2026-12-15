"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccount } from "@/lib/account";
import type { BoardMarks } from "@/lib/boardTop";
import type { GameId } from "@/lib/games";
import { boardOf, boardPath, isKept, readBoard, type Board } from "@/lib/rounds";
import type { Scope } from "@/lib/training";
import type { SaveState } from "./useRoundSaver";

const LINK = "underline underline-offset-2 hover:no-underline";

type Props = {
  game: GameId;
  easy?: boolean;
  slug: string;
  scope: Scope;
  /** The round's result as a leaderboard counts it: what `Best` calls `first`, and the time. */
  first: number;
  ms: number;
  state: SaveState;
};

/**
 * The line under a finished round's result that says what became of it: kept
 * in the player's account, and where that puts them on the leaderboard, or
 * what signing in would have made of it. Nothing on a site without accounts,
 * and nothing after a practice round, which is never kept.
 */
export default function RoundSaved({
  game,
  easy = false,
  slug,
  scope,
  first,
  ms,
  state,
}: Props) {
  const account = useAccount();
  if (account.status === "off" || account.status === "loading" || !isKept(scope)) return null;

  if (account.status === "out") {
    if (scope === "training") {
      return (
        <p className="mt-1 text-sm text-muted">
          <Link href="/account" className={`text-ink ${LINK}`}>
            Sign in
          </Link>{" "}
          to keep your rounds and see your stats.
        </p>
      );
    }
    return <Invitation board={boardOf(game, easy)} slug={slug} first={first} ms={ms} />;
  }
  // Signed in after the round had ended: it was not sent, and there is nothing to say.
  if (state === "idle" || state === "skipped") return null;
  if (state === "saving") return <p className="mt-1 text-sm text-muted">Saving the round…</p>;
  if (state === "failed") {
    return (
      <p className="mt-1 text-sm font-medium text-bad" role="status">
        This round could not be saved to your account.
      </p>
    );
  }
  if (state === "limited") {
    return (
      <p className="mt-1 text-sm font-medium text-bad" role="status">
        Not saved: that was too many rounds in a short time.
      </p>
    );
  }
  if (scope === "training") {
    return <p className="mt-1 text-sm text-muted">Saved to your history.</p>;
  }
  if (account.username === null) {
    return (
      <p className="mt-1 text-sm">
        Saved.{" "}
        <Link href="/account" className={LINK}>
          Choose a username
        </Link>{" "}
        to appear on the leaderboard.
      </p>
    );
  }
  return <Standing board={boardOf(game, easy)} slug={slug} />;
}

/**
 * For a player who is not signed in, after a round of a whole map: where the
 * round would stand on this week's board, and what signing in is good for.
 * The board comes from the site's own server (app/api/board), and the round
 * is compared with it here: nothing about the round is sent anywhere.
 */
function Invitation({
  board,
  slug,
  first,
  ms,
}: {
  board: Board;
  slug: string;
  first: number;
  ms: number;
}) {
  const [place, setPlace] = useState<{ rank: number; players: number } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/board/${board}/${slug}`)
      .then((response): Promise<BoardMarks> | null => (response.ok ? response.json() : null))
      .then(
        (top) => {
          if (!alive || !top) return;
          // As the board ranks: more on the first try, then the shorter time.
          const ahead = top.marks.filter(([f, t]) => f > first || (f === first && t < ms)).length;
          // Behind every row that was given, on a board that has more of
          // them: then there is no telling how far behind.
          if (ahead === top.marks.length && ahead < top.players) return;
          setPlace({ rank: ahead + 1, players: top.players + 1 });
        },
        // Without the board, the line still says what signing in is good for.
        () => {},
      );
    return () => {
      alive = false;
    };
  }, [board, slug, first, ms]);

  const leaderboard = (
    <Link href={boardPath(board, slug)} className={LINK}>
      leaderboard
    </Link>
  );

  return (
    <>
      {place && (
        <p className="mt-1 text-sm tabular-nums">
          {place.players === 1 ? (
            <>Nobody has finished this map this week: this round would lead the {leaderboard}.</>
          ) : (
            <>
              On this week’s {leaderboard} this round would be place {place.rank} of{" "}
              {place.players}.
            </>
          )}
        </p>
      )}
      <p className="mt-1 text-sm text-muted">
        <Link href="/account" className={`text-ink ${LINK}`}>
          Sign in
        </Link>{" "}
        to keep your rounds, see your stats and appear on the leaderboards.
      </p>
    </>
  );
}

/**
 * Where the player stands on this week's board of the map now that the round
 * is saved: by their best round of the week, which need not be this one.
 */
function Standing({ board, slug }: { board: Board; slug: string }) {
  const [place, setPlace] = useState<{ rank: number; players: number } | null>(null);

  useEffect(() => {
    let alive = true;
    readBoard(board, slug, "week", 1).then(
      (page) => {
        const mine = page.rows.find((row) => row.me);
        if (alive && mine) setPlace({ rank: mine.rank, players: page.players });
      },
      // Without the place, the line still says the round was saved.
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [board, slug]);

  return (
    <p className="mt-1 text-sm tabular-nums">
      Saved.{" "}
      {place && (
        <>
          Your best this week: place {place.rank} of {place.players}.{" "}
        </>
      )}
      <Link href={boardPath(board, slug)} className={LINK}>
        Leaderboard
      </Link>
    </p>
  );
}
