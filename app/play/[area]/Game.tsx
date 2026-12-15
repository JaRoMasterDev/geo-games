"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatTime, saveBest, useBestScores } from "@/lib/best";
import {
  AREA_BY_SLUG,
  COUNTRY_BY_ID,
  REGION_NAMES,
  countriesOf,
  type Country,
} from "@/lib/countries";
import type { Shape } from "@/lib/geo";
import { MAP_COLORS } from "@/lib/palette";
import { dealMap, type Scope } from "@/lib/training";
import AskedFlag from "../../_components/AskedFlag";
import MapTitle from "../../_components/MapTitle";
import MapView, { type MapLabel, type Spot, type Tier } from "../../_components/MapView";
import {
  headlineSize,
  loadShapes,
  projectArea,
  shuffled,
  useElementSize,
} from "../../_components/mapClient";
import ProgressStrip from "../../_components/ProgressStrip";
import RoundResults from "../../_components/RoundResults";
import { useRoundSaver } from "../../_components/useRoundSaver";
import { useRoundLimit } from "../../_components/TrainingRounds";
import { useAsked } from "../../_components/useAsked";

// ------------------------------------------------------------------ data ---

// ------------------------------------------------------------------ quiz ---

/** Wrong guesses allowed before the answer is given away. */
const MAX_WRONG = 3;

type Quiz = {
  /** Country ids in the order they are asked. */
  order: string[];
  index: number;
  /** Wrong guesses on the current country. */
  wrong: number;
  /** 0 = no hint, 1 = spotlight, 2 = answer given away. */
  hint: 0 | 1 | 2;
  results: Record<string, Tier>;
  /** What the round covers. Only a round of the whole map counts for best scores. */
  scope: Scope;
  /** Random offset of the hint spotlight for the current country, each in -1..1. */
  seed: [number, number];
  done: boolean;
};

function newQuiz(ids: string[], scope: Scope): Quiz {
  return {
    order: shuffled(ids),
    index: 0,
    wrong: 0,
    hint: 0,
    results: {},
    scope,
    seed: [0, 0],
    done: false,
  };
}

type Note = { text: string; tone: "good" | "bad" | "info" };

// ------------------------------------------------------------- component ---

export default function Game({ slug }: { slug: string }) {
  const area = AREA_BY_SLUG.get(slug)!;
  const countries = useMemo(() => countriesOf(area), [area]);
  const targetIds = useMemo(() => new Set(countries.map((c) => c.id)), [countries]);
  const limit = useRoundLimit();

  const [shapes, setShapes] = useState<Shape[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [mode, setMode] = useState<"quiz" | "explore">("quiz");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [note, setNote] = useState<Note | null>(null);
  const [labels, setLabels] = useState<MapLabel[]>([]);
  const [flash, setFlash] = useState<{ id: string; key: number } | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const { state: saved, save, reset: forget } = useRoundSaver();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hovered, setHovered] = useState<Shape | null>(null);

  const [boxRef, size] = useElementSize<HTMLDivElement>();
  const best = useBestScores("find")[slug];
  const labelTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flashCount = useRef(0);

  // Load the map data, then deal the first round.
  useEffect(() => {
    let alive = true;
    loadShapes().then(
      (loaded) => {
        if (!alive) return;
        setShapes(loaded);
        const first = dealMap([...targetIds], limit);
        setQuiz((current) => current ?? newQuiz(first.asked, first.scope));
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

  // Explore shows the finished map: every country printed in its colour.
  const allFound = useMemo(() => {
    const tiers: Record<string, Tier> = {};
    for (const id of targetIds) tiers[id] = "first";
    return tiers;
  }, [targetIds]);

  const target: Country | null =
    quiz && !quiz.done ? (COUNTRY_BY_ID.get(quiz.order[quiz.index]) ?? null) : null;
  const playing = mode === "quiz" && !!map && !!target;
  const ask = useAsked("find", countries, quiz?.order, quiz?.index ?? 0);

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

  /** Shows a status line and, briefly, name labels on the map. */
  const announce = useCallback((next: Note | null, nextLabels: MapLabel[] = []) => {
    setNote(next);
    setLabels(nextLabels);
    clearTimeout(labelTimer.current);
    if (nextLabels.length > 0) {
      labelTimer.current = setTimeout(() => setLabels([]), 1800);
    }
  }, []);

  const startRound = useCallback(
    (ids: string[], scope: Scope) => {
      setQuiz(newQuiz(ids, scope));
      setElapsed(0);
      setFlash(null);
      setNewBest(false);
      forget();
      setMode("quiz");
      setResetKey((n) => n + 1);
      announce(null);
    },
    [announce, forget],
  );

  const giveHint = useCallback(() => {
    if (!quiz || !target || quiz.hint === 2) return;
    setResetKey((n) => n + 1);
    if (quiz.hint === 0) {
      setQuiz({ ...quiz, hint: 1, seed: [Math.random() * 2 - 1, Math.random() * 2 - 1] });
      announce({ text: "It is somewhere inside the circle.", tone: "info" });
    } else {
      setQuiz({ ...quiz, hint: 2 });
      announce({ text: "The answer is blinking. Click it to continue.", tone: "info" });
    }
  }, [quiz, target, announce]);

  const pickInQuiz = useCallback(
    (shape: Shape) => {
      if (!quiz || !target) return;
      const id = shape.id;

      if (id === target.id) {
        const tier: Tier =
          quiz.hint === 2 ? "missed" : quiz.wrong === 0 && quiz.hint === 0 ? "first" : "later";
        const results = { ...quiz.results, [id]: tier };
        const index = quiz.index + 1;
        const done = index >= quiz.order.length;
        setQuiz({ ...quiz, results, index, wrong: 0, hint: 0, done });
        setFlash(null);
        announce(
          {
            text:
              tier === "first"
                ? `Correct: ${shape.name}.`
                : tier === "later"
                  ? `Found: ${shape.name}.`
                  : `That’s ${shape.name}.`,
            tone: tier === "missed" ? "info" : "good",
          },
          [{ id, text: shape.name, tone: tier === "missed" ? undefined : "good" }],
        );
        if (done) {
          setResetKey((n) => n + 1);
          if (quiz.scope === "map") {
            const first = Object.values(results).filter((t) => t === "first").length;
            setNewBest(saveBest("find", slug, { first, total: quiz.order.length, ms: elapsed }));
          }
          save({ game: "find", slug, scope: quiz.scope, order: quiz.order, results, ms: elapsed });
        }
        return;
      }

      if (!targetIds.has(id)) {
        announce({ text: `${shape.name} isn’t part of this map.`, tone: "info" }, [
          { id, text: shape.name },
        ]);
        return;
      }

      if (quiz.results[id]) {
        announce({ text: `You already found ${shape.name}.`, tone: "info" }, [
          { id, text: shape.name },
        ]);
        return;
      }

      const wrong = quiz.wrong + 1;
      const giveAway = wrong >= MAX_WRONG && quiz.hint < 2;
      setQuiz({ ...quiz, wrong, hint: giveAway ? 2 : quiz.hint });
      setFlash({ id, key: ++flashCount.current });
      if (giveAway) setResetKey((n) => n + 1);
      announce(
        {
          text: giveAway
            ? `That one is ${shape.name}. The answer is blinking now. Click it.`
            : `Not quite. That one is ${shape.name}.`,
          tone: "bad",
        },
        [{ id, text: shape.name, tone: "bad" }],
      );
    },
    [quiz, target, targetIds, announce, slug, elapsed, save],
  );

  const pickInExplore = useCallback((shape: Shape) => {
    setSelectedId((current) => (current === shape.id ? null : shape.id));
  }, []);

  // Space asks for a hint.
  useEffect(() => {
    if (!playing) return;
    function onKey(event: KeyboardEvent) {
      if (event.code !== "Space" || event.repeat) return;
      const el = event.target as HTMLElement | null;
      if (el && (el.tagName === "BUTTON" || el.tagName === "A" || el.tagName === "INPUT")) return;
      event.preventDefault();
      giveHint();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, giveHint]);

  const spot: Spot | null = useMemo(() => {
    if (!map || !size || !quiz || !target || quiz.hint !== 1 || mode !== "quiz") return null;
    const p = map.byId.get(target.id);
    if (!p?.anchor) return null;
    const r = Math.max(Math.min(size.width, size.height) * 0.19, p.radius * 1.5 + 24);
    const slack = Math.max(0, r - p.radius - 16) * 0.7;
    return { x: p.anchor[0] + quiz.seed[0] * slack, y: p.anchor[1] + quiz.seed[1] * slack, r };
  }, [map, size, quiz, target, mode]);

  const exploreLabels = useMemo(() => {
    const out: MapLabel[] = [];
    if (hovered && hovered.id !== selectedId) out.push({ id: hovered.id, text: hovered.name });
    const selected = selectedId ? map?.byId.get(selectedId) : undefined;
    if (selected) out.push({ id: selected.shape.id, text: selected.shape.name });
    return out;
  }, [hovered, selectedId, map]);

  const total = quiz?.order.length ?? limit ?? countries.length;
  const answered = quiz?.index ?? 0;
  const selectedCountry = selectedId ? (COUNTRY_BY_ID.get(selectedId) ?? null) : null;
  const selectedShape = selectedId ? (map?.byId.get(selectedId)?.shape ?? null) : null;

  const showResults = mode === "quiz" && !!quiz?.done;
  const exploreName = selectedShape?.name ?? hovered?.name ?? null;
  /** What the question calls the country: its name, unless the flag is to be enough. */
  const subject = ask.named ? (target?.name ?? "") : "this country";

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-11 shrink-0 items-stretch border-b border-ink text-sm">
        <Link
          href="/"
          className="flex items-center gap-2 border-r border-ink px-3 font-medium hover:bg-tint sm:px-4"
        >
          <span aria-hidden="true">←</span>
          <span className="hidden sm:inline">All maps</span>
          <span className="sr-only sm:hidden">All maps</span>
        </Link>
        <MapTitle name={area.name} />
        <div role="group" aria-label="Mode" className="ml-auto flex shrink-0">
          {(["quiz", "explore"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m);
                setHovered(null);
              }}
              className={`border-l border-ink px-3 font-medium capitalize sm:px-5 ${
                mode === m ? "bg-ink text-paper" : "hover:bg-tint"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </header>

      {mode === "quiz" ? (
        <section
          className={`shrink-0 border-b border-ink px-3 pb-2 pt-2 sm:px-4 ${ask.flag ? "ask" : ""}`}
        >
          {ask.flag && (
            <AskedFlag country={target} named={ask.named} onFail={ask.onFlagFail} />
          )}
          <div className="flex items-end justify-between gap-4">
            <p
              className={`ask-line flex h-9 min-w-0 items-end leading-none sm:h-11 ${headlineSize(subject)}`}
            >
              <span className="truncate pb-0.5">
                {target ? (
                  <>
                    Where is{" "}
                    {ask.named ? <strong className="font-extrabold">{subject}</strong> : subject}?
                  </>
                ) : quiz?.done ? (
                  <strong className="font-extrabold">Round finished</strong>
                ) : (
                  "Loading the map"
                )}
              </span>
            </p>
            <p className="shrink-0 text-right text-sm leading-tight tabular-nums">
              <span className="block font-semibold">
                {Math.min(answered + (target ? 1 : 0), total)} of {total}
              </span>
              <span className="block text-muted" aria-label="Elapsed time">
                {formatTime(elapsed)}
              </span>
            </p>
          </div>

          <ProgressStrip
            order={quiz?.order ?? NO_ORDER}
            results={quiz?.results ?? NO_TIERS}
            current={quiz && !quiz.done ? quiz.index : null}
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
              <span className="text-muted">{target ? "Click it on the map." : ""}</span>
            )}
          </p>
        </section>
      ) : (
        <section className="shrink-0 border-b border-ink px-3 pb-2 pt-2 sm:px-4">
          <p
            className={`flex h-9 items-end leading-none sm:h-11 ${headlineSize(exploreName ?? "")}`}
          >
            <span className="truncate pb-0.5">
              {exploreName ? (
                <strong className="font-extrabold">{exploreName}</strong>
              ) : (
                "Point at a country"
              )}
            </span>
          </p>
          <p className="mt-2 h-[38px] truncate text-sm text-muted">
            {selectedCountry
              ? `${REGION_NAMES[selectedCountry.region]} · ISO code ${selectedCountry.iso2}`
              : selectedShape
                ? "A territory, not one of the 197 countries in this game."
                : "Hover or tap the map, or pick a name from the list."}
          </p>
        </section>
      )}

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
              tiers={mode === "quiz" ? (quiz?.results ?? NO_TIERS) : allFound}
              revealId={mode === "quiz" && quiz?.hint === 2 && target ? target.id : null}
              selectedId={mode === "explore" ? selectedId : null}
              flash={mode === "quiz" ? flash : null}
              spot={spot}
              labels={mode === "quiz" ? labels : exploreLabels}
              resetKey={resetKey}
              onPick={mode === "quiz" ? pickInQuiz : pickInExplore}
              onHover={mode === "explore" ? setHovered : undefined}
            />
          ) : (
            <div className="absolute inset-0 grid place-items-center text-sm text-muted">
              {loadFailed
                ? "The map could not be loaded. Reload the page to try again."
                : "Loading the map"}
            </div>
          )}

          {playing && quiz && (
            <button
              type="button"
              onClick={giveHint}
              disabled={quiz.hint === 2}
              className="absolute bottom-0 left-0 flex h-11 items-center gap-3 border-r border-t border-ink bg-paper px-4 text-sm font-semibold hover:bg-tint disabled:text-muted disabled:hover:bg-paper"
            >
              {quiz.hint === 0 ? "Hint" : quiz.hint === 1 ? "Show me" : "Shown on the map"}
              {quiz.hint < 2 && (
                <span className="hidden font-normal text-muted sm:inline">space bar</span>
              )}
            </button>
          )}
        </div>

        {showResults && quiz && (
          <RoundResults
            game="find"
            slug={slug}
            areaName={area.name}
            order={quiz.order}
            results={quiz.results}
            scope={quiz.scope}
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

        {mode === "explore" && (
          <aside className="h-44 shrink-0 overflow-y-auto border-t border-ink lg:h-auto lg:w-72 lg:border-l lg:border-t-0">
            {area.regions.map((region) => (
              <div key={region}>
                {area.regions.length > 1 && (
                  <h2 className="sticky top-0 border-b border-line bg-paper px-3 py-1.5 text-sm font-bold">
                    {REGION_NAMES[region]}
                  </h2>
                )}
                <ul>
                  {countries
                    .filter((c) => c.region === region)
                    .map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          aria-pressed={selectedId === c.id}
                          onClick={() => {
                            setSelectedId(c.id);
                            setResetKey((n) => n + 1);
                          }}
                          className={`flex w-full items-baseline gap-3 px-3 py-1.5 text-left text-sm ${
                            selectedId === c.id
                              ? "bg-ink font-semibold text-paper"
                              : "hover:bg-tint"
                          }`}
                        >
                          <span className="w-5 shrink-0 text-xs tabular-nums opacity-60">
                            {c.iso2}
                          </span>
                          <span className="truncate">{c.name}</span>
                        </button>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </aside>
        )}
      </div>
    </div>
  );
}

const NO_TIERS: Readonly<Record<string, Tier>> = {};
const NO_ORDER: readonly string[] = [];
