"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccount } from "@/lib/account";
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
  state: SaveState;
};

/**
 * The line under a finished round's result that says what became of it: kept
 * in the player's account, and where that puts them on the leaderboard, or
 * that signing in would keep it. Nothing on a site without accounts, and
 * nothing after a practice round, which is never kept.
 */
export default function RoundSaved({ game, easy = false, slug, scope, state }: Props) {
  const account = useAccount();
  if (account.status === "off" || account.status === "loading" || !isKept(scope)) return null;

  if (account.status === "out") {
    return (
      <p className="mt-1 text-sm text-muted">
        <Link href="/account" className={`text-ink ${LINK}`}>
          Sign in
        </Link>{" "}
        to keep your rounds and appear on the leaderboards.
      </p>
    );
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
