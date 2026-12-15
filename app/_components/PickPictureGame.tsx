"use client";

import Link from "next/link";
import { formatTime } from "@/lib/best";
import { COUNTRY_BY_ID } from "@/lib/countries";
import { GAME_BY_ID } from "@/lib/games";
import { PICTURES, type PictureKind } from "@/lib/pictures";
import AskedFlag from "./AskedFlag";
import { headlineSize, picRatio } from "./mapClient";
import MapTitle from "./MapTitle";
import type { Tier } from "./MapView";
import Picture from "./Picture";
import PictureSheet from "./PictureSheet";
import ProgressStrip from "./ProgressStrip";
import RoundResults from "./RoundResults";
import { useAsked } from "./useAsked";
import { inkOnly, usePictureRound } from "./usePictureRound";

const NO_TIERS: Readonly<Record<string, Tier>> = {};
const NO_ORDER: readonly string[] = [];

/**
 * Type size for "Which flag is …?" and "Which shape is …?". The question is
 * longer than the "Where is …?" that `headlineSize` was made for, by about the
 * noun, so names move up a size and the very longest get one more step down
 * on a phone. Thin letters count half: "flag" is narrower than "shape" by
 * more than its one letter less.
 */
function questionSize(name: string, noun: string): string {
  const thin = noun.replace(/[^filjrt]/g, "").length;
  const longer = Math.round(noun.length - thin / 2) + 2;
  if (name.length + longer > 31) {
    return "text-lg font-stretch-extra-condensed sm:text-4xl sm:font-stretch-condensed";
  }
  return headlineSize(name + " ".repeat(longer));
}

/**
 * The "pick" game of a picture kind ("Pick the flag", "Pick the shape"): one
 * country at a time is named and the player picks its picture out of four.
 */
export default function PickPictureGame({ slug, kind }: { slug: string; kind: PictureKind }) {
  const game = usePictureRound(kind, "pick", slug);
  const { area, round, target, options } = game;
  const set = PICTURES[kind];
  const { noun } = set;
  const GAME = GAME_BY_ID[set.games.pick];
  const loading = `Loading the ${set.plural}`;
  const ask = useAsked(GAME.id, game.countries, round?.order, round?.index ?? 0);
  /** What the question calls the country: its name, unless the flag is to be enough. */
  const subject = ask.named ? (target?.name ?? "") : "this country";

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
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
        <p className="ml-auto flex shrink-0 items-center border-l border-ink bg-ink px-3 font-medium text-paper sm:px-5">
          {GAME.title}
        </p>
      </header>

      <section
        className={`shrink-0 border-b border-ink px-3 pb-2 pt-2 sm:px-4 ${ask.flag ? "ask" : ""}`}
      >
        {ask.flag && <AskedFlag country={target} named={ask.named} onFail={ask.onFlagFail} />}
        <div className="flex items-end justify-between gap-4">
          <p
            className={`ask-line flex h-9 min-w-0 items-end leading-none sm:h-11 ${questionSize(subject, noun)}`}
          >
            <span className="truncate pb-0.5">
              {target ? (
                <>
                  Which {noun} is{" "}
                  {ask.named ? <strong className="font-extrabold">{subject}</strong> : subject}?
                </>
              ) : round?.done ? (
                <strong className="font-extrabold">Round finished</strong>
              ) : (
                loading
              )}
            </span>
          </p>
          <p className="shrink-0 text-right text-sm leading-tight tabular-nums">
            <span className="block font-semibold">
              {game.asked} of {game.total}
            </span>
            <span className="block text-muted" aria-label="Elapsed time">
              {formatTime(game.elapsed)}
            </span>
          </p>
        </div>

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
            <span className="text-muted">{target ? `Pick its ${noun}.` : ""}</span>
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
              areaName={area.name}
              order={round.order}
              results={round.results}
              scope={round.scope}
              training={game.training}
              elapsed={game.elapsed}
              newBest={game.newBest}
              best={game.best}
              saved={game.saved}
              colorOf={inkOnly}
              onPractice={(ids) => game.start(ids, "practice")}
              onReplay={() => game.replay()}
            />
          </>
        ) : (
          <div
            className="pic-box flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden bg-sea p-3 sm:p-6"
            style={picRatio(set)}
          >
            {round && target && options ? (
              <ol className="pic-four">
                {options.map((id, i) => {
                  const country = COUNTRY_BY_ID.get(id);
                  if (!country) return null;
                  const tried = round.picked.includes(id);
                  const marked = round.revealed && id === target.id;
                  return (
                    // Keyed by place, so the keyboard focus stays put from one country to the next.
                    <li key={i} className="min-w-0">
                      <button
                        type="button"
                        // Not `disabled`: a button that disables itself under the finger drops the focus.
                        aria-disabled={tried || undefined}
                        onClick={() => {
                          if (!tried) game.answer(id);
                        }}
                        className="group block w-full border border-ink bg-paper text-left focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        <Picture
                          key={id}
                          kind={kind}
                          country={country}
                          alt={`${noun[0].toUpperCase()}${noun.slice(1)} ${i + 1}`}
                          className={`border-b border-ink ${tried ? "opacity-25" : ""}`}
                        />
                        <span
                          className={`flex h-8 items-center gap-2 px-2 text-sm ${
                            marked ? "bg-ink text-paper" : tried ? "" : "group-hover:bg-tint"
                          }`}
                        >
                          {/* The picture's alt text already numbers it. */}
                          <span aria-hidden="true" className="shrink-0 text-xs tabular-nums opacity-60">
                            {i + 1}
                          </span>
                          {tried ? (
                            <span className="truncate font-medium text-bad" title={country.name}>
                              {country.name}
                            </span>
                          ) : (
                            marked && <span className="truncate font-semibold">This one. Continue</span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-muted">{loading}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
