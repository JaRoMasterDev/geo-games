"use client";

// What the picture games share, with flags and with outlines alike: the
// round, how an answer is scored, the clock and the best result.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { saveBest, useBestScores, type BestStore } from "@/lib/best";
import { AREA_BY_SLUG, COUNTRY_BY_ID, countriesOf, type Country } from "@/lib/countries";
import { readEasy, writeEasy } from "@/lib/easy";
import {
  PICTURES,
  dealOptions,
  preloadPictures,
  type PictureKind,
  type PictureMode,
  type PictureSet,
} from "@/lib/pictures";
import { shuffled } from "@/lib/random";
import { dealMap, type Scope } from "@/lib/training";
import type { Tier } from "./MapView";
import { useRoundLimit } from "./TrainingRounds";
import { useRoundSaver } from "./useRoundSaver";

/** Wrong answers allowed before the answer is given away, as in the map games. */
const MAX_WRONG = 3;

type PictureRound = {
  /** Country ids in the order they are asked. */
  order: string[];
  /** The four country ids offered for each country asked, the country itself among them. */
  options: Record<string, string[]>;
  index: number;
  /** Wrong answers on the current country. */
  wrong: number;
  /** Ids of the wrong answers given on the current country. */
  picked: string[];
  /** The "name" game: whether the four options were asked for as a hint. */
  hinted: boolean;
  /** Whether the answer has been given away. Choosing it then only moves on. */
  revealed: boolean;
  results: Record<string, Tier>;
  /** What the round covers. Only a round of the whole map counts for best results. */
  scope: Scope;
  /** The "name" game: whether every country comes with four options instead of the text field. */
  easy: boolean;
  done: boolean;
};

type Note = { text: string; tone: "good" | "bad" | "info" };

/** The pictures are the colour here, or have none, so the marks for how it went are printed in plain ink. */
export function inkOnly(): string {
  return "var(--ink)";
}

function newRound(
  ids: readonly string[],
  pool: readonly Country[],
  scope: Scope,
  easy: boolean,
  twinOf: PictureSet["twinOf"],
): PictureRound {
  const order = shuffled(ids);
  const options: Record<string, string[]> = {};
  for (const id of order) {
    const country = COUNTRY_BY_ID.get(id);
    if (country) options[id] = dealOptions(country, pool, twinOf);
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
    scope,
    easy,
    done: false,
  };
}

/** The countries whose pictures the question at `index` puts on screen. */
function picturesShown(mode: PictureMode, round: PictureRound, index: number): Country[] {
  const id = round.order[index];
  if (id === undefined) return [];
  const ids = mode === "pick" ? (round.options[id] ?? []) : [id];
  return ids.flatMap((i) => COUNTRY_BY_ID.get(i) ?? []);
}

/** One game of one kind on one map: `mode` "name" shows a picture to be named, "pick" names a country to pick the picture of. */
export function usePictureRound(kind: PictureKind, mode: PictureMode, slug: string) {
  const area = AREA_BY_SLUG.get(slug)!;
  const countries = useMemo(() => countriesOf(area), [area]);
  const ids = useMemo(() => countries.map((c) => c.id), [countries]);
  const limit = useRoundLimit();
  const set = PICTURES[kind];
  const { noun, twinOf } = set;

  const [round, setRound] = useState<PictureRound | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [note, setNote] = useState<Note | null>(null);
  const [newBest, setNewBest] = useState(false);
  const { state: saved, save, reset: forget } = useRoundSaver();
  /** Whether the first round has been dealt. */
  const dealt = useRef(false);

  // The first round is dealt in the browser, once its first pictures are in,
  // so the clock does not run while a picture loads. Only once: this runs
  // again each time the page is shown after it was left, and the round that
  // was in progress then is to be found as it was.
  useEffect(() => {
    if (dealt.current) return;
    let alive = true;
    const { asked, scope } = dealMap(ids, limit);
    const first = newRound(asked, countries, scope, mode === "name" && readEasy(kind), twinOf);
    preloadPictures(kind, picturesShown(mode, first, 0)).then(() => {
      if (!alive) return;
      dealt.current = true;
      setRound(first);
    });
    return () => {
      alive = false;
    };
  }, [countries, ids, limit, kind, mode, twinOf]);

  // Fetch the next question's pictures while this one is being answered.
  // Pictures already fetched are not fetched again.
  useEffect(() => {
    if (round && !round.done) {
      void preloadPictures(kind, picturesShown(mode, round, round.index + 1));
    }
  }, [kind, mode, round]);

  const store: BestStore = mode === "name" && round?.easy ? set.easyStore : set.games[mode];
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
        if (done && round.scope === "map") {
          const first = Object.values(results).filter((t) => t === "first").length;
          setNewBest(saveBest(store, slug, { first, total: round.order.length, ms: elapsed }));
        }
        if (done) {
          save({
            game: set.games[mode],
            easy: mode === "name" && round.easy,
            slug,
            scope: round.scope,
            order: round.order,
            results,
            ms: elapsed,
          });
        }
        return;
      }

      // Once the answer is given away, only the answer moves on.
      if (round.revealed) return;

      if (twinOf(target.id) === id) {
        setNote({ text: `Looks like the ${noun} of ${guess.name}, but it is not.`, tone: "info" });
        return;
      }
      if (round.picked.includes(id)) {
        setNote({ text: `You already tried ${guess.name}.`, tone: "info" });
        return;
      }

      const wrong = round.wrong + 1;
      const revealed = wrong >= MAX_WRONG;
      setRound({ ...round, wrong, picked: [...round.picked, id], revealed });
      if (mode === "pick") {
        setNote({
          text: revealed
            ? `That one is ${guess.name}. Click the ${noun} that is left.`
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
    [round, target, mode, noun, twinOf, store, slug, elapsed, set, save],
  );

  /** The "name" game: first shows the four options, then gives the answer away. */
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

  /** Deals a new round of the given countries. */
  const start = useCallback(
    (asked: readonly string[], scope: Scope, easy?: boolean) => {
      setRound(newRound(asked, countries, scope, easy ?? round?.easy ?? false, twinOf));
      setElapsed(0);
      setNewBest(false);
      forget();
      setNote(null);
    },
    [countries, round?.easy, twinOf, forget],
  );

  /** Deals a new round of the map: all of it, or a training round. */
  const replay = useCallback(
    (easy?: boolean) => {
      const { asked, scope } = dealMap(ids, limit);
      start(asked, scope, easy);
    },
    [start, ids, limit],
  );

  /** Switches the "name" game between typing and four options, and starts a new round. */
  const setEasy = useCallback(
    (easy: boolean) => {
      writeEasy(kind, easy);
      replay(easy);
    },
    [replay, kind],
  );

  /** A message on the status line that is not about a right or wrong answer. */
  const say = useCallback((text: string, tone: Note["tone"] = "info") => {
    setNote({ text, tone });
  }, []);

  /** The current question's options, when they are on screen. */
  const options =
    round && target && (mode === "pick" || round.easy || round.hinted || round.revealed)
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

  const total = round?.order.length ?? limit ?? countries.length;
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
    /** What became of the finished round in the player's account. */
    saved,
    /** Whether the page deals training rounds. */
    training: limit !== null,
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
