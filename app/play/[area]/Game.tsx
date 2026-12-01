"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { formatTime, saveBest, useBestScores } from "@/lib/best";
import {
  AREA_BY_SLUG,
  COUNTRY_BY_ID,
  REGION_NAMES,
  countriesOf,
  type Country,
} from "@/lib/countries";
import { buildShapes, projectShapes, projectionFor, type Shape } from "@/lib/geo";
import { MAP_COLORS } from "@/lib/palette";
import MapView, { type MapLabel, type Spot, type Tier } from "./MapView";

// ------------------------------------------------------------------ data ---

let shapesPromise: Promise<Shape[]> | undefined;

function loadShapes(): Promise<Shape[]> {
  shapesPromise ??= import("world-atlas/countries-50m.json").then((m) => buildShapes(m.default));
  shapesPromise.catch(() => {
    shapesPromise = undefined;
  });
  return shapesPromise;
}

function shuffled<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ------------------------------------------------------------------ quiz ---

/** Strip at the bottom of the map kept free for the floating hint button. */
const HINT_BAR_HEIGHT = 56;

/**
 * Type size for the question line. On a phone the longest names only fit on
 * one line at a smaller size and a narrower width; from `sm` up there is room.
 */
function questionSize(name: string): string {
  if (name.length > 26) return "text-xl font-stretch-extra-condensed sm:text-4xl sm:font-stretch-condensed";
  if (name.length > 20) return "text-xl font-stretch-condensed sm:text-4xl";
  if (name.length > 11) return "text-2xl font-stretch-condensed sm:text-4xl";
  return "text-3xl font-stretch-condensed sm:text-4xl";
}

const TIER_LABEL: Record<Tier, string> = {
  first: "First try",
  later: "Hints or extra tries",
  missed: "Not guessed",
};

/** The same marks the map uses, as a CSS background: solid, striped or dotted. */
function swatch(color: string, tier: Tier): CSSProperties {
  if (tier === "first") return { background: color };
  if (tier === "later") {
    return {
      background: `repeating-linear-gradient(135deg, ${color} 0 2px, var(--land) 2px 4px)`,
    };
  }
  return {
    backgroundColor: "var(--land)",
    backgroundImage: `radial-gradient(${color} 1.1px, transparent 1.5px)`,
    backgroundSize: "4px 4px",
  };
}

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
  /** Whether this round covers the whole area (only those count for best scores). */
  full: boolean;
  /** Random offset of the hint spotlight for the current country, each in -1..1. */
  seed: [number, number];
  done: boolean;
};

function newQuiz(ids: string[], full: boolean): Quiz {
  return {
    order: shuffled(ids),
    index: 0,
    wrong: 0,
    hint: 0,
    results: {},
    full,
    seed: [0, 0],
    done: false,
  };
}

type Note = { text: string; tone: "good" | "bad" | "info" };

type Size = { width: number; height: number };

/** Tracks an element's size; later changes are debounced because re-projecting is costly. */
function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<Size | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let measured = false;
    const observer = new ResizeObserver(([entry]) => {
      const next = {
        width: Math.round(entry.contentRect.width),
        height: Math.round(entry.contentRect.height),
      };
      // A hidden page reports 0×0; keep the last real size.
      if (next.width < 50 || next.height < 50) return;
      clearTimeout(timer);
      timer = setTimeout(
        () => {
          measured = true;
          setSize((prev) =>
            prev && prev.width === next.width && prev.height === next.height ? prev : next,
          );
        },
        measured ? 140 : 0,
      );
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, []);

  return [ref, size] as const;
}

// ------------------------------------------------------------- component ---

export default function Game({ slug }: { slug: string }) {
  const area = AREA_BY_SLUG.get(slug)!;
  const countries = useMemo(() => countriesOf(area), [area]);
  const targetIds = useMemo(() => new Set(countries.map((c) => c.id)), [countries]);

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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hovered, setHovered] = useState<Shape | null>(null);

  const [boxRef, size] = useElementSize<HTMLDivElement>();
  const best = useBestScores()[slug];
  const labelTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const flashCount = useRef(0);

  // Load the map data, then deal the first round.
  useEffect(() => {
    let alive = true;
    loadShapes().then(
      (loaded) => {
        if (!alive) return;
        setShapes(loaded);
        setQuiz((current) => current ?? newQuiz([...targetIds], true));
      },
      () => alive && setLoadFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [targetIds]);

  useEffect(() => () => clearTimeout(labelTimer.current), []);

  const map = useMemo(() => {
    if (!shapes || !size) return null;
    const pad = Math.round(Math.min(size.width, size.height) * 0.04);
    const projection = projectionFor(area, size.width, size.height, pad, HINT_BAR_HEIGHT);
    const projected = projectShapes(shapes, projection).filter((p) => p.d !== "");
    return { projected, byId: new Map(projected.map((p) => [p.shape.id, p])) };
  }, [shapes, size, area]);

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
    (ids: string[], full: boolean) => {
      setQuiz(newQuiz(ids, full));
      setElapsed(0);
      setFlash(null);
      setNewBest(false);
      setMode("quiz");
      setResetKey((n) => n + 1);
      announce(null);
    },
    [announce],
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
          if (quiz.full) {
            const first = Object.values(results).filter((t) => t === "first").length;
            setNewBest(saveBest(slug, { first, total: quiz.order.length, ms: elapsed }));
          }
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
    [quiz, target, targetIds, announce, slug, elapsed],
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

  const total = quiz?.order.length ?? countries.length;
  const answered = quiz?.index ?? 0;
  const firstTry = quiz ? Object.values(quiz.results).filter((t) => t === "first").length : 0;
  const toReview = quiz
    ? quiz.order.filter((id) => quiz.results[id] && quiz.results[id] !== "first")
    : [];
  const selectedCountry = selectedId ? (COUNTRY_BY_ID.get(selectedId) ?? null) : null;
  const selectedShape = selectedId ? (map?.byId.get(selectedId)?.shape ?? null) : null;

  const showResults = mode === "quiz" && !!quiz?.done;
  const exploreName = selectedShape?.name ?? hovered?.name ?? null;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-11 shrink-0 items-stretch border-b border-ink text-sm">
        <Link
          href="/"
          className="flex items-center gap-2 border-r border-ink px-3 font-medium hover:bg-mark hover:text-mark-ink sm:px-4"
        >
          <span aria-hidden="true">←</span>
          <span className="hidden sm:inline">All maps</span>
          <span className="sr-only sm:hidden">All maps</span>
        </Link>
        <h1 className="flex min-w-0 items-center px-3 font-semibold sm:px-4">
          <span className="truncate">{area.name}</span>
        </h1>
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
                mode === m ? "bg-ink text-paper" : "hover:bg-mark hover:text-mark-ink"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </header>

      {mode === "quiz" ? (
        <section className="shrink-0 border-b border-ink px-3 pb-2 pt-2 sm:px-4">
          <div className="flex items-end justify-between gap-4">
            <p
              className={`flex h-9 min-w-0 items-end leading-none sm:h-11 ${questionSize(target?.name ?? "")}`}
            >
              <span className="truncate pb-0.5">
                {target ? (
                  <>
                    Where is <strong className="font-extrabold">{target.name}</strong>?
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

          {/* One cell per country, marked the way it was found. */}
          <ol
            aria-hidden="true"
            className={`mt-2 flex h-2 border border-ink ${total <= 60 ? "gap-px bg-ink" : ""}`}
          >
            {(quiz?.order ?? []).map((id, i) => {
              const tier = quiz?.results[id];
              return (
                <li
                  key={id}
                  className={`flex-1 ${
                    tier ? "" : i === quiz?.index && !quiz.done ? "bg-ink" : "bg-paper"
                  }`}
                  style={tier ? swatch(colorOf(id), tier) : undefined}
                />
              );
            })}
          </ol>

          <p className="mt-1.5 h-5 truncate text-sm" role="status" aria-live="polite">
            {note ? (
              <span
                className={
                  note.tone === "good"
                    ? "bg-mark px-1 text-mark-ink"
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
            className={`flex h-9 items-end leading-none sm:h-11 ${questionSize(exploreName ?? "")}`}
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
              className="absolute bottom-0 left-0 flex h-11 items-center gap-3 border-r border-t border-ink bg-paper px-4 text-sm font-semibold hover:bg-mark hover:text-mark-ink disabled:text-muted disabled:hover:bg-paper"
            >
              {quiz.hint === 0 ? "Hint" : quiz.hint === 1 ? "Show me" : "Shown on the map"}
              {quiz.hint < 2 && (
                <span className="hidden font-normal text-muted sm:inline">space bar</span>
              )}
            </button>
          )}
        </div>

        {showResults && quiz && (
          <aside
            aria-labelledby="results-title"
            className="max-h-[58%] shrink-0 overflow-y-auto border-t border-ink p-4 lg:max-h-none lg:w-88 lg:border-l lg:border-t-0 lg:p-5"
          >
            <h2
              id="results-title"
              className="font-stretch-condensed text-4xl font-extrabold leading-none"
            >
              {firstTry} of {total} on the first try
            </h2>
            <p className="mt-2 text-sm tabular-nums text-muted">
              {area.name}
              {!quiz.full && ", practice round"} · {formatTime(elapsed)}
            </p>
            {quiz.full && (newBest || best) && (
              <p className="mt-1 text-sm tabular-nums">
                {newBest ? (
                  <span className="bg-mark px-1 text-mark-ink">Your best result on this map.</span>
                ) : (
                  best && `Your best: ${best.first} of ${best.total} in ${formatTime(best.ms)}.`
                )}
              </p>
            )}

            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-y border-line py-2 text-sm">
              {(["first", "later", "missed"] as const).map((tier) => (
                <li key={tier} className="flex items-center gap-2 tabular-nums">
                  <span className="h-3 w-3 border border-ink" style={swatch("var(--ink)", tier)} />
                  {TIER_LABEL[tier]}{" "}
                  {quiz.order.filter((id) => quiz.results[id] === tier).length}
                </li>
              ))}
            </ul>

            {toReview.length > 0 && (
              <ul className="mt-3 text-sm">
                {toReview.map((id) => (
                  <li key={id} className="flex items-center gap-2 py-0.5">
                    <span
                      className="h-3 w-3 shrink-0 border border-ink"
                      style={swatch(colorOf(id), quiz.results[id])}
                    />
                    {COUNTRY_BY_ID.get(id)?.name}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5 flex flex-col gap-2 text-sm font-semibold">
              {toReview.length > 0 && (
                <button
                  type="button"
                  onClick={() => startRound(toReview, false)}
                  className="h-11 bg-ink px-4 text-left text-paper hover:bg-mark hover:text-mark-ink"
                >
                  Practice {toReview.length === 1 ? "that one" : `those ${toReview.length}`} again
                </button>
              )}
              <button
                type="button"
                onClick={() => startRound([...targetIds], true)}
                className={`h-11 px-4 text-left hover:bg-mark hover:text-mark-ink ${
                  toReview.length > 0 ? "border border-ink" : "bg-ink text-paper"
                }`}
              >
                Play the whole map again
              </button>
              <Link
                href="/"
                className="flex h-11 items-center border border-ink px-4 hover:bg-mark hover:text-mark-ink"
              >
                Choose another map
              </Link>
            </div>
          </aside>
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
                              ? "bg-mark font-semibold text-mark-ink"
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
