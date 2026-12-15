"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatTime } from "@/lib/best";
import { COUNTRY_BY_ID, type Country } from "@/lib/countries";
import { GAME_BY_ID } from "@/lib/games";
import { ANY_COUNTRY } from "@/lib/names";
import { PICTURES, type PictureKind } from "@/lib/pictures";
import CountryInput from "./CountryInput";
import { headlineSize, picRatio } from "./mapClient";
import MapTitle from "./MapTitle";
import type { Tier } from "./MapView";
import Picture from "./Picture";
import PictureSheet from "./PictureSheet";
import ProgressStrip from "./ProgressStrip";
import RoundResults from "./RoundResults";
import { inkOnly, usePictureRound } from "./usePictureRound";
import { useVisibleHeight } from "./useVisibleHeight";

const QUESTION = "Which country is this?";
const NO_TIERS: Readonly<Record<string, Tier>> = {};
const NO_ORDER: readonly string[] = [];

/**
 * The "name" game of a picture kind ("Name the flag", "Name the shape"): one
 * picture at a time is shown and the player names its country, by typing it
 * or, in easy mode and after a hint, by picking it from four.
 */
export default function NamePictureGame({ slug, kind }: { slug: string; kind: PictureKind }) {
  const game = usePictureRound(kind, "name", slug);
  const { area, round, target, options } = game;
  const set = PICTURES[kind];
  const { noun } = set;
  const GAME = GAME_BY_ID[set.games.name];
  const loading = `Loading the ${set.plural}`;

  const [input, setInput] = useState("");
  /**
   * The question during which the other mode was pressed once: it waits for a
   * second press, and no longer once the round has moved on.
   */
  const [confirmAt, setConfirmAt] = useState<number | null>(null);
  const confirmSwitch = confirmAt !== null && confirmAt === round?.index;
  const visibleHeight = useVisibleHeight();
  const optionsRef = useRef<HTMLOListElement>(null);
  const answerRef = useRef<HTMLButtonElement>(null);

  // The text field and its Hint button go when the options come, and the
  // focus with them. Put it on what is there to press next: the first option,
  // or the answer once that is given away and nothing else is left.
  const hinted = !!round?.hinted;
  const revealed = !!round?.revealed;
  useEffect(() => {
    if (revealed) {
      answerRef.current?.focus();
    } else if (hinted) {
      optionsRef.current
        ?.querySelector<HTMLButtonElement>('button:not([aria-disabled="true"])')
        ?.focus();
    }
  }, [hinted, revealed]);

  function guess(country: Country) {
    setInput("");
    game.answer(country.id);
  }

  function handleInput(value: string) {
    setInput(value);
    // The right name is taken the moment it is complete, unless it could still
    // turn into another country's name ("Niger"): then Enter decides.
    const country = ANY_COUNTRY.find(value);
    if (country && country.id === target?.id && !ANY_COUNTRY.couldGrow(value, () => true)) {
      guess(country);
    }
  }

  function chooseMode(easy: boolean) {
    if (!round || round.easy === easy) {
      setConfirmAt(null);
      return;
    }
    // Switching starts a new round, so a round under way asks first.
    const underWay = !round.done && (round.index > 0 || round.wrong > 0 || round.hinted);
    if (underWay && !confirmSwitch) {
      setConfirmAt(round.index);
      return;
    }
    setConfirmAt(null);
    setInput("");
    game.setEasy(easy);
  }

  const counter = (
    <p className="shrink-0 text-right text-sm leading-tight tabular-nums">
      <span className="block font-semibold">
        {game.asked} of {game.total}
      </span>
      <span className="block text-muted" aria-label="Elapsed time">
        {formatTime(game.elapsed)}
      </span>
    </p>
  );

  const hintButton = round && target && !round.easy && !round.revealed && (
    <button
      type="button"
      onClick={() => {
        // What was typed so far must not turn up again under the next picture.
        setInput("");
        game.hint();
      }}
      className="flex shrink-0 items-center border border-ink bg-paper px-3 text-sm font-semibold hover:bg-tint"
    >
      {round.hinted ? "Show me" : "Hint"}
    </button>
  );

  const typing = !!round && !!target && !options;
  const headline = round?.done ? "Round finished" : round ? QUESTION : loading;

  return (
    <div
      className="flex h-dvh flex-col overflow-hidden"
      // Follows the keyboard on a phone, so the picture stays in view while typing.
      style={visibleHeight ? { height: visibleHeight } : undefined}
    >
      <header className="flex h-11 shrink-0 items-stretch border-b border-ink text-sm">
        <Link
          href={GAME.indexPath}
          className="flex items-center gap-2 border-r border-ink px-3 font-medium hover:bg-tint sm:px-4"
        >
          <span aria-hidden="true">←</span>
          <span className="hidden sm:inline">All maps</span>
          <span className="sr-only sm:hidden">All maps</span>
        </Link>
        <MapTitle name={area.name} />
        <div role="group" aria-label="How to answer" className="ml-auto flex shrink-0">
          {[false, true].map((easy) => {
            const current = !!round && round.easy === easy;
            const asking = confirmSwitch && !current;
            return (
              <button
                key={String(easy)}
                type="button"
                aria-pressed={current}
                disabled={!round}
                onClick={() => chooseMode(easy)}
                onBlur={() => setConfirmAt(null)}
                className={`border-l border-ink px-3 font-medium sm:px-5 ${
                  // While the other mode asks to be confirmed, it alone is marked.
                  (confirmSwitch ? asking : current) ? "bg-ink text-paper" : "hover:bg-tint"
                }`}
              >
                {asking ? "Start over?" : easy ? "Easy" : "Normal"}
              </button>
            );
          })}
        </div>
      </header>

      <section className="shrink-0 border-b border-ink px-3 pb-2 pt-2 sm:px-4">
        {typing ? (
          <CountryInput
            value={input}
            onChange={handleInput}
            onGuess={guess}
            onUnclear={(message) => game.say(message, "bad")}
            label={set.askLabel}
            placeholder="Which country?"
            aside={counter}
            trailing={hintButton}
          />
        ) : (
          <>
            <div className="flex items-end justify-between gap-4">
              <p
                className={`flex h-9 min-w-0 items-end leading-none sm:h-11 ${headlineSize(headline)}`}
              >
                <span className="truncate pb-0.5">
                  {round?.done ? <strong className="font-extrabold">{headline}</strong> : headline}
                </span>
              </p>
              {counter}
            </div>
            {/* The row stays when its button goes, so the picture does not jump. */}
            {round && target && !round.easy && (
              <div className="mt-2 flex h-9 justify-end">{hintButton}</div>
            )}
          </>
        )}

        <ProgressStrip
          order={round?.order ?? NO_ORDER}
          results={round?.results ?? NO_TIERS}
          current={null}
          colorOf={inkOnly}
        />

        <p className="mt-1.5 h-5 truncate text-sm" role="status" aria-live="polite">
          {game.note ? (
            <span
              className={
                game.note.tone === "good"
                  ? "bg-ink px-1 text-paper"
                  : game.note.tone === "bad"
                    ? "font-medium text-bad"
                    : "text-muted"
              }
            >
              {game.note.text}
            </span>
          ) : (
            <span className="text-muted">
              {!target
                ? ""
                : typing
                  ? set.ask
                  : "Pick the country."}
            </span>
          )}
        </p>
      </section>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {round?.done ? (
          <>
            <PictureSheet kind={kind} order={round.order} results={round.results} />
            <RoundResults
              game={GAME.id}
              slug={slug}
              areaName={round.easy ? `${area.name}, easy` : area.name}
              easy={round.easy}
              order={round.order}
              results={round.results}
              scope={round.scope}
              training={game.training}
              elapsed={game.elapsed}
              newBest={game.newBest}
              best={game.best}
              saved={game.saved}
              colorOf={inkOnly}
              onPractice={(ids) => {
                setInput("");
                game.start(ids, "practice");
              }}
              onReplay={() => {
                setInput("");
                game.replay();
              }}
            />
          </>
        ) : (
          <div className="pic-stage flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-sea">
            <div
              className="pic-box flex min-h-24 flex-1 items-center justify-center p-3 sm:p-6"
              style={picRatio(set)}
            >
              {target ? (
                <Picture
                  key={target.id}
                  kind={kind}
                  country={target}
                  alt={`The ${noun} in question`}
                  className="pic-one border border-ink"
                />
              ) : (
                <p className="text-sm text-muted">{loading}</p>
              )}
            </div>

            {round && target && options && (
              <ol
                ref={optionsRef}
                className="pic-choices mx-auto grid w-full max-w-2xl shrink-0 grid-cols-1 gap-2 px-3 pb-3 sm:grid-cols-2 sm:px-6 sm:pb-6"
              >
                {options.map((id, i) => {
                  const isAnswer = id === target.id;
                  const tried = round.picked.includes(id);
                  const marked = round.revealed && isAnswer;
                  const off = tried || (round.revealed && !isAnswer);
                  return (
                    // Keyed by place, so the keyboard focus stays put from one picture to the next.
                    <li key={i}>
                      <button
                        type="button"
                        ref={marked ? answerRef : undefined}
                        // Not `disabled`: a button that disables itself under the finger drops the focus.
                        aria-disabled={off || undefined}
                        onClick={() => {
                          if (!off) game.answer(id);
                        }}
                        className={`flex h-11 w-full items-center gap-3 border px-3 text-left font-semibold focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ink sm:h-12 ${
                          marked
                            ? "border-ink bg-ink text-paper"
                            : off
                              ? "border-line bg-paper text-muted"
                              : "border-ink bg-paper hover:bg-tint"
                        }`}
                      >
                        <span className="w-3 shrink-0 text-xs font-normal tabular-nums opacity-60">
                          {i + 1}
                        </span>
                        <span className={`truncate ${tried ? "line-through" : ""}`}>
                          {COUNTRY_BY_ID.get(id)?.name}
                        </span>
                        {marked && <span className="ml-auto shrink-0 text-sm font-normal">Continue</span>}
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
