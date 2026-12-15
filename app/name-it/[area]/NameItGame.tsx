"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { formatTime, saveBest, useBestScores } from "@/lib/best";
import { AREA_BY_SLUG, COUNTRY_BY_ID, countriesOf, type Country } from "@/lib/countries";
import type { Shape } from "@/lib/geo";
import { ANY_COUNTRY } from "@/lib/names";
import { MAP_COLORS } from "@/lib/palette";
import { dealMap, type Scope } from "@/lib/training";
import MapTitle from "../../_components/MapTitle";
import MapView, { type MapLabel, type Tier } from "../../_components/MapView";
import {
  loadShapes,
  projectArea,
  shuffled,
  useElementSize,
} from "../../_components/mapClient";
import ProgressStrip from "../../_components/ProgressStrip";
import RoundResults from "../../_components/RoundResults";
import { useRoundSaver } from "../../_components/useRoundSaver";
import { useRoundLimit } from "../../_components/TrainingRounds";

/** Wrong names allowed before the answer is given away. */
const MAX_WRONG = 3;

type Round = {
  /** Country ids in the order they are asked. */
  order: string[];
  index: number;
  /** Wrong names entered for the current country. */
  wrong: number;
  /** Whether the hint for the current country has been used. */
  hinted: boolean;
  results: Record<string, Tier>;
  /** What the round covers. Only a round of the whole map counts for best results. */
  scope: Scope;
  done: boolean;
};

function newRound(ids: string[], scope: Scope): Round {
  return { order: shuffled(ids), index: 0, wrong: 0, hinted: false, results: {}, scope, done: false };
}

/** A nudge that stops short of the answer: the first letter and how long the name is. */
function hintFor(name: string): string {
  const words = name.split(/[\s-]+/);
  const first = name[0].toUpperCase();
  return words.length > 1
    ? `It starts with ${first} and has ${words.length} words.`
    : `It starts with ${first} and has ${name.length} letters.`;
}

type Note = { text: string; tone: "good" | "bad" | "info" };

const NO_LABELS: MapLabel[] = [];
const NO_TIERS: Readonly<Record<string, Tier>> = {};
const NO_ORDER: readonly string[] = [];

/**
 * The "Name it" game: one country at a time is marked on the map and the
 * player types its name.
 */
export default function NameItGame({ slug }: { slug: string }) {
  const area = AREA_BY_SLUG.get(slug)!;
  const countries = useMemo(() => countriesOf(area), [area]);
  const targetIds = useMemo(() => new Set(countries.map((c) => c.id)), [countries]);
  const limit = useRoundLimit();

  const [shapes, setShapes] = useState<Shape[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [round, setRound] = useState<Round | null>(null);
  const [input, setInput] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [note, setNote] = useState<Note | null>(null);
  const [labels, setLabels] = useState<MapLabel[]>(NO_LABELS);
  const [resetKey, setResetKey] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const { state: saved, save, reset: forget } = useRoundSaver();

  const [boxRef, size] = useElementSize<HTMLDivElement>();
  const best = useBestScores("nameit")[slug];
  const inputRef = useRef<HTMLInputElement>(null);
  const labelTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Load the map data, then deal the first round.
  useEffect(() => {
    let alive = true;
    loadShapes().then(
      (loaded) => {
        if (!alive) return;
        setShapes(loaded);
        const first = dealMap([...targetIds], limit);
        setRound((current) => current ?? newRound(first.asked, first.scope));
      },
      () => alive && setLoadFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [targetIds, limit]);

  useEffect(() => () => clearTimeout(labelTimer.current), []);

  const map = useMemo(
    () => (shapes && size ? projectArea(area, shapes, size) : null),
    [shapes, size, area],
  );

  const colorOf = useMemo(() => {
    const byId = new Map((shapes ?? []).map((s) => [s.id, MAP_COLORS[s.color]]));
    return (id: string) => byId.get(id) ?? "var(--ink)";
  }, [shapes]);

  const target: Country | null =
    round && !round.done ? (COUNTRY_BY_ID.get(round.order[round.index]) ?? null) : null;
  const playing = !!map && !!target;

  // The clock only runs while a country is waiting for its name.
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

  /** Shows a status line and, briefly, name labels on the map. */
  const announce = useCallback((next: Note | null, nextLabels: MapLabel[] = NO_LABELS) => {
    setNote(next);
    setLabels(nextLabels);
    clearTimeout(labelTimer.current);
    if (nextLabels.length > 0) {
      labelTimer.current = setTimeout(() => setLabels(NO_LABELS), 1800);
    }
  }, []);

  /** Records how the current country went and moves on to the next one. */
  const settle = useCallback(
    (tier: Tier, text: string) => {
      if (!round || !target) return;
      const results = { ...round.results, [target.id]: tier };
      const index = round.index + 1;
      const done = index >= round.order.length;
      setRound({ ...round, results, index, wrong: 0, hinted: false, done });
      setInput("");
      setResetKey((n) => n + 1);
      announce({ text, tone: tier === "missed" ? "info" : "good" }, [
        { id: target.id, text: target.name },
      ]);
      if (done && round.scope === "map") {
        const first = Object.values(results).filter((t) => t === "first").length;
        setNewBest(saveBest("nameit", slug, { first, total: round.order.length, ms: elapsed }));
      }
      if (done) {
        save({ game: "nameit", slug, scope: round.scope, order: round.order, results, ms: elapsed });
      }
    },
    [round, target, announce, slug, elapsed, save],
  );

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const value = event.target.value;
    setInput(value);
    // The right name is taken the moment it is complete.
    if (round && target && ANY_COUNTRY.find(value)?.id === target.id) {
      settle(round.wrong === 0 && !round.hinted ? "first" : "later", `Correct: ${target.name}.`);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!round || !target || input.trim() === "") return;
    const guess = ANY_COUNTRY.find(input);
    if (!guess) {
      // A typo is not a wrong answer.
      announce({ text: "No country by that name. Check the spelling.", tone: "bad" });
      inputRef.current?.select();
      return;
    }
    if (guess.id === target.id) {
      settle(round.wrong === 0 && !round.hinted ? "first" : "later", `Correct: ${target.name}.`);
      return;
    }
    const wrong = round.wrong + 1;
    if (wrong >= MAX_WRONG) {
      settle("missed", `Not ${guess.name}. That was ${target.name}.`);
      return;
    }
    setRound({ ...round, wrong });
    setInput("");
    announce({ text: `Not ${guess.name}. Try again.`, tone: "bad" });
  }

  function giveHint() {
    if (!round || !target) return;
    if (!round.hinted) {
      setRound({ ...round, hinted: true });
      announce({ text: hintFor(target.name), tone: "info" });
    } else {
      settle("missed", `That was ${target.name}.`);
    }
    inputRef.current?.focus();
  }

  const startRound = useCallback(
    (ids: string[], scope: Scope) => {
      setRound(newRound(ids, scope));
      setInput("");
      setElapsed(0);
      setNewBest(false);
      forget();
      setResetKey((n) => n + 1);
      announce(null);
      // The input is back on screen after this render.
      setTimeout(() => inputRef.current?.focus(), 0);
    },
    [announce, forget],
  );

  const pick = useCallback(
    (shape: Shape) => {
      if (!round || !targetIds.has(shape.id)) return;
      if (round.results[shape.id]) {
        announce({ text: shape.name, tone: "info" }, [{ id: shape.id, text: shape.name }]);
      }
    },
    [round, targetIds, announce],
  );

  const total = round?.order.length ?? limit ?? countries.length;
  const asked = round ? Math.min(round.index + (target ? 1 : 0), total) : 0;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-11 shrink-0 items-stretch border-b border-ink text-sm">
        <Link
          href="/name-it"
          className="flex items-center gap-2 border-r border-ink px-3 font-medium hover:bg-tint sm:px-4"
        >
          <span aria-hidden="true">←</span>
          <span className="hidden sm:inline">All maps</span>
          <span className="sr-only sm:hidden">All maps</span>
        </Link>
        <MapTitle name={area.name} />
        <p className="ml-auto flex shrink-0 items-center border-l border-ink bg-ink px-3 font-medium text-paper sm:px-5">
          Name it
        </p>
      </header>

      <section className="shrink-0 border-b border-ink px-3 pb-2 pt-2 sm:px-4">
        <form onSubmit={handleSubmit} className="flex items-end justify-between gap-4">
          {round?.done ? (
            <p className="flex h-9 min-w-0 items-end text-3xl leading-none font-stretch-condensed sm:h-11 sm:text-4xl">
              <strong className="truncate pb-0.5 font-extrabold">Round finished</strong>
            </p>
          ) : (
            <input
              ref={inputRef}
              value={input}
              onChange={handleChange}
              aria-label="Name of the marked country"
              placeholder="Which country is marked?"
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="go"
              className="h-9 min-w-0 flex-1 border-b-2 border-ink bg-transparent text-2xl font-extrabold leading-none font-stretch-condensed outline-none placeholder:font-normal placeholder:text-muted focus:shadow-[0_2px_0_0_var(--ink)] sm:h-11 sm:text-4xl"
            />
          )}
          <p className="shrink-0 text-right text-sm leading-tight tabular-nums">
            <span className="block font-semibold">
              {asked} of {total}
            </span>
            <span className="block text-muted" aria-label="Elapsed time">
              {formatTime(elapsed)}
            </span>
          </p>
        </form>

        <ProgressStrip
          order={round?.order ?? NO_ORDER}
          results={round?.results ?? NO_TIERS}
          current={round && !round.done ? round.index : null}
          colorOf={colorOf}
        />

        <p className="mt-1.5 h-5 truncate text-sm" role="status" aria-live="polite">
          {note ? (
            <span
              className={
                note.tone === "good"
                  ? "bg-ink px-1 text-paper"
                  : note.tone === "bad"
                    ? "font-medium text-bad"
                    : "text-muted"
              }
            >
              {note.text}
            </span>
          ) : (
            <span className="text-muted">
              {target ? "Type the name of the country shown in black." : ""}
            </span>
          )}
        </p>
      </section>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div ref={boxRef} className="relative min-h-0 min-w-0 flex-1 bg-sea">
          {map && size ? (
            <MapView
              width={size.width}
              height={size.height}
              projected={map.projected}
              byId={map.byId}
              wrap={map.wrap}
              targetIds={targetIds}
              tiers={round?.results ?? NO_TIERS}
              revealId={null}
              selectedId={target?.id ?? null}
              flash={null}
              spot={null}
              labels={labels}
              resetKey={resetKey}
              onPick={pick}
              passive
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center text-sm text-muted">
              {loadFailed
                ? "The map could not be loaded. Reload the page to try again."
                : "Loading the map"}
            </div>
          )}

          {playing && round && (
            <button
              type="button"
              onClick={giveHint}
              className="absolute bottom-0 left-0 flex h-11 items-center border-r border-t border-ink bg-paper px-4 text-sm font-semibold hover:bg-tint"
            >
              {round.hinted ? "Show me" : "Hint"}
            </button>
          )}
        </div>

        {round?.done && (
          <RoundResults
            game="nameit"
            slug={slug}
            areaName={area.name}
            order={round.order}
            results={round.results}
            scope={round.scope}
            training={limit !== null}
            elapsed={elapsed}
            newBest={newBest}
            best={best}
            saved={saved}
            colorOf={colorOf}
            onPractice={(ids) => startRound(ids, "practice")}
            onReplay={() => {
              const next = dealMap([...targetIds], limit);
              startRound(next.asked, next.scope);
            }}
          />
        )}
      </div>
    </div>
  );
}
