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
import { AREA_BY_SLUG, REGION_NAMES, countriesOf, type Country } from "@/lib/countries";
import type { Shape } from "@/lib/geo";
import { ANY_COUNTRY, nameMatcher } from "@/lib/names";
import { MAP_COLORS } from "@/lib/palette";
import { dealMap } from "@/lib/training";
import MapTitle from "../../_components/MapTitle";
import MapView, { type MapLabel, type Tier } from "../../_components/MapView";
import OtherGames from "../../_components/OtherGames";
import RoundSaved from "../../_components/RoundSaved";
import { useRoundLimit } from "../../_components/TrainingRounds";
import { useRoundSaver } from "../../_components/useRoundSaver";
import {
  headlineSize,
  loadShapes,
  projectArea,
  swatch,
  useElementSize,
} from "../../_components/mapClient";

type Note = { text: string; tone: "good" | "bad" | "info" };

const NO_LABELS: MapLabel[] = [];

/**
 * The naming game: type country names until every country on the map has
 * been named. Each accepted name colours its country in. A training round
 * shades most of the map and leaves some countries light: the light ones are
 * those to name.
 */
export default function NameGame({ slug }: { slug: string }) {
  const area = AREA_BY_SLUG.get(slug)!;
  const mapCountries = useMemo(() => countriesOf(area), [area]);
  const limit = useRoundLimit();
  const training = limit !== null;
  /**
   * The countries to name this round: the whole map, or the ones picked for a
   * training round. Picking is random, and only happens in the browser: a
   * page is rendered on the server without a limit.
   */
  const [countries, setCountries] = useState<readonly Country[]>(() =>
    training ? dealMap(mapCountries, limit).asked : mapCountries,
  );
  const targetIds = useMemo(() => new Set(countries.map((c) => c.id)), [countries]);
  const matcher = useMemo(() => nameMatcher(countries), [countries]);
  const total = countries.length;

  const [shapes, setShapes] = useState<Shape[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  /** Ids of the named countries, in the order they were named. */
  const [named, setNamed] = useState<string[]>([]);
  const [gaveUp, setGaveUp] = useState(false);
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  const [input, setInput] = useState("");
  /** Whether the player began typing before the map was drawn. */
  const [early, setEarly] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [note, setNote] = useState<Note | null>(null);
  const [labels, setLabels] = useState<MapLabel[]>(NO_LABELS);
  const [resetKey, setResetKey] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const { state: saved, save, reset: forget } = useRoundSaver();
  const scope = training ? "training" : "map";

  const [boxRef, size] = useElementSize<HTMLDivElement>();
  const best = useBestScores("name")[slug];
  const inputRef = useRef<HTMLInputElement>(null);
  const labelTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    let alive = true;
    loadShapes().then(
      (loaded) => alive && setShapes(loaded),
      () => alive && setLoadFailed(true),
    );
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => () => clearTimeout(labelTimer.current), []);

  const map = useMemo(
    () => (shapes && size ? projectArea(area, shapes, size) : null),
    [shapes, size, area],
  );

  const colorOf = useMemo(() => {
    const byId = new Map((shapes ?? []).map((s) => [s.id, MAP_COLORS[s.color]]));
    return (id: string) => byId.get(id) ?? "var(--ink)";
  }, [shapes]);

  const namedSet = useMemo(() => new Set(named), [named]);
  const finished = gaveUp || named.length === total;
  // The text field is there before the map is, and takes names. Whoever
  // starts typing then is playing, and their time is not the shorter for it.
  const playing = (!!map || early) && !finished;

  // Named countries are coloured in; after giving up, the rest appear dotted.
  const tiers = useMemo(() => {
    const out: Record<string, Tier> = {};
    for (const id of named) out[id] = "first";
    if (gaveUp) {
      for (const id of targetIds) out[id] ??= "missed";
    }
    return out;
  }, [named, gaveUp, targetIds]);

  // The clock runs from the moment the map is up, or the first key if that
  // comes sooner, until the round ends.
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

  /** Saves the round as it ended: the countries named count as got, the rest as not guessed. */
  const saveRound = useCallback(
    (namedIds: readonly string[]) => {
      save({
        game: "name",
        slug,
        scope,
        order: countries.map((c) => c.id),
        results: Object.fromEntries(namedIds.map((id) => [id, "first" as const])),
        ms: elapsed,
      });
    },
    [save, slug, scope, countries, elapsed],
  );

  const accept = useCallback(
    (country: Country) => {
      const next = [...named, country.id];
      setNamed(next);
      setInput("");
      announce({ text: country.name, tone: "good" }, [{ id: country.id, text: country.name }]);
      if (next.length === total) {
        setResetKey((n) => n + 1);
        if (!training) setNewBest(saveBest("name", slug, { first: total, total, ms: elapsed }));
        saveRound(next);
      }
    },
    [named, total, training, announce, slug, elapsed, saveRound],
  );

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const value = event.target.value;
    setInput(value);
    setEarly(true);
    setConfirmGiveUp(false);
    // Take a name the moment it is complete, unless it could still turn into
    // a longer one ("Niger" while Nigeria is open): then Enter decides.
    const country = matcher.find(value);
    if (
      country &&
      !namedSet.has(country.id) &&
      !matcher.couldGrow(value, (c) => !namedSet.has(c.id))
    ) {
      accept(country);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (finished || input.trim() === "") return;
    const country = matcher.find(input);
    if (country && !namedSet.has(country.id)) {
      accept(country);
    } else if (country) {
      setInput("");
      announce({ text: `${country.name} is already on the map.`, tone: "info" }, [
        { id: country.id, text: country.name },
      ]);
    } else {
      const elsewhere = ANY_COUNTRY.find(input);
      announce({
        text: !elsewhere
          ? "No country by that name. Check the spelling."
          : mapCountries.includes(elsewhere)
            ? `${elsewhere.name} is not in this round.`
            : `${elsewhere.name} is not on this map.`,
        tone: "bad",
      });
      // Select the rejected text so the next keystroke replaces it.
      inputRef.current?.select();
    }
  }

  function giveUp() {
    if (!confirmGiveUp) {
      setConfirmGiveUp(true);
      return;
    }
    setConfirmGiveUp(false);
    setGaveUp(true);
    setInput("");
    setResetKey((n) => n + 1);
    announce(null);
    if (named.length > 0 && !training) {
      setNewBest(saveBest("name", slug, { first: named.length, total, ms: elapsed }));
    }
    // A round given up before the first name is not one to keep.
    if (named.length > 0) saveRound(named);
  }

  function restart() {
    // Without a limit the round is the map again, and nothing needs redoing for it.
    setCountries(training ? dealMap(mapCountries, limit).asked : mapCountries);
    setNamed([]);
    setGaveUp(false);
    setConfirmGiveUp(false);
    setInput("");
    setElapsed(0);
    setNewBest(false);
    forget();
    setResetKey((n) => n + 1);
    announce(null);
    // The input is back on screen after this render.
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  const pick = useCallback(
    (shape: Shape) => {
      if (!targetIds.has(shape.id)) return;
      if (finished || named.includes(shape.id)) {
        announce({ text: shape.name, tone: "info" }, [{ id: shape.id, text: shape.name }]);
      } else {
        announce({ text: "That one has not been named yet.", tone: "info" });
      }
    },
    [targetIds, finished, named, announce],
  );

  const headline = named.length === total ? `All ${total} named` : `${named.length} of ${total} named`;

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-11 shrink-0 items-stretch border-b border-ink text-sm">
        <Link
          href="/name"
          className="flex items-center gap-2 border-r border-ink px-3 font-medium hover:bg-tint sm:px-4"
        >
          <span aria-hidden="true">←</span>
          <span className="hidden sm:inline">All maps</span>
          <span className="sr-only sm:hidden">All maps</span>
        </Link>
        <MapTitle name={area.name} />
        <p className="ml-auto flex shrink-0 items-center border-l border-ink bg-ink px-3 font-medium text-paper sm:px-5">
          Name them all
        </p>
      </header>

      <section className="shrink-0 border-b border-ink px-3 pb-2 pt-2 sm:px-4">
        <form onSubmit={handleSubmit} className="flex items-end justify-between gap-4">
          {finished ? (
            <p className={`flex h-9 min-w-0 items-end leading-none sm:h-11 ${headlineSize(headline)}`}>
              <strong className="truncate pb-0.5 font-extrabold">{headline}</strong>
            </p>
          ) : (
            <input
              ref={inputRef}
              value={input}
              onChange={handleChange}
              aria-label={`Name a country in ${area.name}`}
              placeholder="Type a country"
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
              {named.length} of {total}
            </span>
            <span className="block text-muted" aria-label="Elapsed time">
              {formatTime(elapsed)}
            </span>
          </p>
        </form>

        {/* One cell per country, coloured in as names come in. */}
        <ol
          aria-hidden="true"
          className={`mt-2 flex h-2 border border-ink ${total <= 60 ? "gap-px bg-ink" : ""}`}
        >
          {countries.map((c, i) => (
            <li
              key={c.id}
              className="flex-1 bg-paper"
              style={i < named.length ? swatch(colorOf(named[i]), "first") : undefined}
            />
          ))}
        </ol>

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
              {finished
                ? ""
                : training
                  ? total === 1
                    ? "Name the one country that is not shaded."
                    : `Name the ${total} countries that are not shaded.`
                  : "Names are taken as you type. Enter confirms short ones."}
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
              tiers={tiers}
              revealId={null}
              selectedId={null}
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

          {playing && (
            <button
              type="button"
              onClick={giveUp}
              onBlur={() => setConfirmGiveUp(false)}
              className={`absolute bottom-0 left-0 flex h-11 items-center border-r border-t border-ink px-4 text-sm font-semibold ${
                confirmGiveUp
                  ? "bg-ink text-paper"
                  : "bg-paper hover:bg-tint"
              }`}
            >
              {confirmGiveUp ? "Show the rest and end the round?" : "Give up"}
            </button>
          )}
        </div>

        <aside
          aria-label="Named countries"
          className={`shrink-0 overflow-y-auto border-t border-ink lg:max-h-none lg:w-80 lg:border-l lg:border-t-0 ${
            finished ? "max-h-[58%]" : "h-40 lg:h-auto"
          }`}
        >
          {finished && (
            <div className="border-b border-ink p-4 lg:p-5">
              <h2 className="text-4xl font-extrabold leading-none font-stretch-condensed">
                {headline}
              </h2>
              <p className="mt-2 text-sm tabular-nums text-muted">
                {area.name}
                {training && ", training round"} · {formatTime(elapsed)}
              </p>
              {training && (
                <p className="mt-1 text-sm text-muted">Not counted towards your best results.</p>
              )}
              {!training && (newBest || best) && (
                <p className="mt-1 text-sm tabular-nums">
                  {newBest ? (
                    <span className="bg-ink px-1 text-paper">Your best result on this map.</span>
                  ) : (
                    best && `Your best: ${best.first} of ${best.total} in ${formatTime(best.ms)}.`
                  )}
                </p>
              )}
              {/* A round given up before the first name is not kept, and stands nowhere. */}
              {named.length > 0 && (
                <RoundSaved
                  game="name"
                  slug={slug}
                  scope={scope}
                  first={named.length}
                  ms={elapsed}
                  state={saved}
                />
              )}
              <div className="mt-4 flex flex-col gap-2 text-sm font-semibold">
                <button
                  type="button"
                  onClick={restart}
                  className="h-11 border border-ink bg-ink px-4 text-left text-paper"
                >
                  {training ? "Play another training round" : "Start over"}
                </button>
                <OtherGames game="name" slug={slug} />
              </div>
            </div>
          )}

          {area.regions.map((region) => {
            const inRegion = countries.filter((c) => c.region === region);
            // A training round may have picked none of a region's countries.
            if (inRegion.length === 0) return null;
            const shown = inRegion.filter((c) => gaveUp || namedSet.has(c.id));
            return (
              <div key={region}>
                <h2 className="sticky top-0 flex items-baseline justify-between gap-3 border-b border-line bg-paper px-3 py-1.5 text-sm font-bold">
                  {REGION_NAMES[region]}
                  <span className="font-normal tabular-nums text-muted">
                    {inRegion.filter((c) => namedSet.has(c.id)).length} of {inRegion.length}
                  </span>
                </h2>
                <ul className="min-h-2">
                  {shown.map((c) => {
                    const wasNamed = namedSet.has(c.id);
                    return (
                      <li
                        key={c.id}
                        className={`flex items-center gap-2 px-3 py-1 text-sm ${wasNamed ? "" : "text-muted"}`}
                      >
                        <span
                          className="h-3 w-3 shrink-0 border border-ink"
                          style={swatch(colorOf(c.id), wasNamed ? "first" : "missed")}
                        />
                        <span className="truncate">{c.name}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </aside>
      </div>
    </div>
  );
}
