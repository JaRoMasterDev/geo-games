"use client";

// Saving a finished round to the player's account, and what became of it,
// for the line under the result (RoundSaved.tsx).

import { useCallback, useRef, useState } from "react";
import { useAccount } from "@/lib/account";
import { recordRound, type FinishedRound, type Saved } from "@/lib/rounds";

/** "idle" while no round has ended, "saving" while one is on its way. */
export type SaveState = "idle" | "saving" | Saved;

export type RoundSaver = {
  state: SaveState;
  /** Call when a round ends. Does nothing for a player who is not signed in. */
  save: (round: FinishedRound) => void;
  /** Call when the next round starts. */
  reset: () => void;
};

export function useRoundSaver(): RoundSaver {
  // Finds out who is signed in while the round is played, not when it ends.
  useAccount();
  const [state, setState] = useState<SaveState>("idle");
  /** Counts rounds, so that a late answer about an earlier one is not shown. */
  const run = useRef(0);

  const save = useCallback((round: FinishedRound) => {
    const mine = ++run.current;
    setState("saving");
    void recordRound(round).then((saved) => {
      if (run.current === mine) setState(saved);
    });
  }, []);

  const reset = useCallback(() => {
    run.current++;
    setState("idle");
  }, []);

  return { state, save, reset };
}
