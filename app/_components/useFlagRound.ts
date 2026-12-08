"use client";

// What the two flag games share: the round, how an answer is scored, the
// clock and the best result.

import { useCallback, useEffect, useMemo, useState } from "react";
import { saveBest, useBestScores, type BestStore } from "@/lib/best";
import { AREA_BY_SLUG, COUNTRY_BY_ID, countriesOf, type Country } from "@/lib/countries";
import { readEasy, writeEasy } from "@/lib/easy";
import { dealOptions, lookalikeOf, preloadFlags } from "@/lib/flags";
import { shuffled } from "@/lib/random";
import type { Tier } from "./MapView";

/** Wrong answers allowed before the answer is given away, as in the map games. */
const MAX_WRONG = 3;

type FlagGameId = "flagname" | "flagpick";

type FlagRound = {
  /** Country ids in the order they are asked. */
  order: string[];
  /** The four country ids offered for each country asked, the country itself among them. */
  options: Record<string, string[]>;
  index: number;
  /** Wrong answers on the current country. */
  wrong: number;
  /** Ids of the wrong answers given on the current country. */
  picked: string[];
  /** "Name the flag": whether the four options were asked for as a hint. */
  hinted: boolean;
  /** Whether the answer has been given away. Choosing it then only moves on. */
  revealed: boolean;
  results: Record<string, Tier>;
  /** Whether this round covers the whole map (only those count for best results). */
  full: boolean;
  /** "Name the flag": whether every country comes with four options instead of the text field. */
  easy: boolean;
  done: boolean;
};

type Note = { text: string; tone: "good" | "bad" | "info" };

/** Every flag is the colour here, so the marks for how it went are printed in plain ink. */
export function inkOnly(): string {
  return "var(--ink)";
}

function newRound(
  ids: readonly string[],
  pool: readonly Country[],
  full: boolean,
  easy: boolean,
): FlagRound {
  const order = shuffled(ids);
  const options: Record<string, string[]> = {};
  for (const id of order) {
    const country = COUNTRY_BY_ID.get(id);
    if (country) options[id] = dealOptions(country, pool);
  }
  return {
    order,
    options,
    index: 0,
    wrong: 0,
    picked: [],
    hinted: false,
    revealed: false,
    results: {},
    full,
    easy,
    done: false,
  };
}

/** The countries whose flags the question at `index` puts on screen. */
function flagsShown(game: FlagGameId, round: FlagRound, index: number): Country[] {
  const id = round.order[index];
  if (id === undefined) return [];
  const ids = game === "flagpick" ? (round.options[id] ?? []) : [id];
  return ids.flatMap((i) => COUNTRY_BY_ID.get(i) ?? []);
}

export function useFlagRound(game: FlagGameId, slug: string) {
  const area = AREA_BY_SLUG.get(slug)!;
  const countries = useMemo(() => countriesOf(area), [area]);

  const [round, setRound] = useState<FlagRound | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [note, setNote] = useState<Note | null>(null);
  const [newBest, setNewBest] = useState(false);

  // The first round is dealt in the browser, once its first flags are in, so
  // the clock does not run while a picture loads.
  useEffect(() => {
    let alive = true;
    const first = newRound(
      countries.map((c) => c.id),
      countries,
      true,
      game === "flagname" && readEasy(),
    );
    preloadFlags(flagsShown(game, first, 0)).then(() => {
      if (alive) setRound(first);
    });
    return () => {
      alive = false;
    };
  }, [countries, game]);

  // Fetch the next question's flags while this one is being answered. Flags
  // already fetched are not fetched again.
  useEffect(() => {
    if (round && !round.done) void preloadFlags(flagsShown(game, round, round.index + 1));
  }, [game, round]);

  const store: BestStore = game === "flagname" && round?.easy ? "flagname-easy" : game;
  const best = useBestScores(store)[slug];

  const target: Country | null =
    round && !round.done ? (COUNTRY_BY_ID.get(round.order[round.index]) ?? null) : null;
  const playing = !!target;

  // The clock only runs while a question is on screen.
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const delta = now - last;
      last = now;
      setElapsed((ms) => ms + delta);
    }, 200);
    return () => clearInterval(timer);
  }, [playing]);

  /** Takes an answer, by country id: one of the options, or a name that was typed. */
  const answer = useCallback(
    (id: string) => {
      if (!round || !target) return;
      const guess = COUNTRY_BY_ID.get(id);
      if (!guess) return;

      if (id === target.id) {
        const tier: Tier = round.revealed
          ? "missed"
          : round.wrong === 0 && !round.hinted
            ? "first"
            : "later";
        const results = { ...round.results, [id]: tier };
        const next = round.index + 1;
        const done = next >= round.order.length;
        setRound({
          ...round,
          results,
          index: next,
          wrong: 0,
          picked: [],
          hinted: false,
          revealed: false,
          done,
        });
        setNote(
          tier === "missed"
            ? { text: `That was ${target.name}.`, tone: "info" }
            : { text: `Correct: ${target.name}.`, tone: "good" },
        );
        if (done && round.full) {
          const first = Object.values(results).filter((t) => t === "first").length;
          setNewBest(saveBest(store, slug, { first, total: round.order.length, ms: elapsed }));
        }
        return;
      }

      // Once the answer is given away, only the answer moves on.
      if (round.revealed) return;

      if (lookalikeOf(target.id) === id) {
        setNote({ text: `Looks like the flag of ${guess.name}, but it is not.`, tone: "info" });
        return;
      }
      if (round.picked.includes(id)) {
        setNote({ text: `You already tried ${guess.name}.`, tone: "info" });
        return;
      }

      const wrong = round.wrong + 1;
      const revealed = wrong >= MAX_WRONG;
      setRound({ ...round, wrong, picked: [...round.picked, id], revealed });
      if (game === "flagpick") {
        setNote({
          text: revealed
            ? `That one is ${guess.name}. Click the flag that is left.`
            : `Not quite. That one is ${guess.name}.`,
          tone: "bad",
        });
      } else {
        setNote({
          text: revealed
            ? `Not ${guess.name}. The answer is marked. Click it.`
            : `Not ${guess.name}. Try again.`,
          tone: "bad",
        });
      }
    },
    [round, target, game, store, slug, elapsed],
  );

  /** "Name the flag": first shows the four options, then gives the answer away. */
  const hint = useCallback(() => {
    if (!round || !target || round.easy || round.revealed) return;
    if (!round.hinted) {
      const left = MAX_WRONG - round.wrong;
      setRound({ ...round, hinted: true });
      setNote({
        text:
          round.wrong === 0
            ? "It is one of these four."
            : `It is one of these four. ${left === 1 ? "One try" : `${left} tries`} left.`,
        tone: "info",
      });
    } else {
      setRound({ ...round, revealed: true });
      setNote({ text: "The answer is marked. Click it to continue.", tone: "info" });
    }
  }, [round, target]);

  /** Deals a new round: the given countries, or the whole map when `full`. */
  const start = useCallback(
    (ids: readonly string[], full: boolean, easy?: boolean) => {
      setRound(newRound(ids, countries, full, easy ?? round?.easy ?? false));
      setElapsed(0);
      setNewBest(false);
      setNote(null);
    },
    [countries, round?.easy],
  );

  const replay = useCallback(
    () =>
      start(
        countries.map((c) => c.id),
        true,
      ),
    [start, countries],
  );

  /** Switches "Name the flag" between typing and four options, and starts the map over. */
  const setEasy = useCallback(
    (easy: boolean) => {
      writeEasy(easy);
      start(
        countries.map((c) => c.id),
        true,
        easy,
      );
    },
    [start, countries],
  );

  /** A message on the status line that is not about a right or wrong answer. */
  const say = useCallback((text: string, tone: Note["tone"] = "info") => {
    setNote({ text, tone });
  }, []);

  /** The current question's options, when they are on screen. */
  const options =
    round && target && (game === "flagpick" || round.easy || round.hinted || round.revealed)
      ? (round.options[target.id] ?? null)
      : null;

  // The number keys pick an option.
  useEffect(() => {
    if (!options) return;
    const shown = options;
    function onKey(event: KeyboardEvent) {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      const el = event.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      const id = shown[Number(event.key) - 1];
      if (!/^[1-9]$/.test(event.key) || id === undefined) return;
      event.preventDefault();
      answer(id);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [options, answer]);

  const total = round?.order.length ?? countries.length;
  const asked = round ? Math.min(round.index + (target ? 1 : 0), total) : 0;

  return {
    area,
    countries,
    round,
    target,
    options,
    elapsed,
    note,
    newBest,
    best,
    total,
    asked,
    answer,
    hint,
    start,
    replay,
    setEasy,
    say,
  };
}
