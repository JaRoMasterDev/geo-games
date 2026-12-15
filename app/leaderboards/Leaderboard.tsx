"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { useAccount } from "@/lib/account";
import { formatTime } from "@/lib/best";
import { AREAS, AREA_BY_SLUG, GROUPS, countriesOf } from "@/lib/countries";
import { GAMES, GAME_BY_ID, type GameKind } from "@/lib/games";
import {
  PERIODS,
  boardPath,
  boardTitle,
  isBoard,
  isPeriod,
  partsOf,
  readBoard,
  type Board,
  type BoardPage,
  type Period,
} from "@/lib/rounds";
import { easyStoreOf } from "@/lib/pictures";
import { SheetSection } from "../_components/Sheet";
import TickBox from "../_components/TickBox";

const LINK = "underline underline-offset-2 hover:no-underline";
const SELECT =
  "h-9 max-w-full border border-ink bg-paper px-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

const TH = "border-b border-ink py-1.5 pr-4 text-left font-semibold";
const TH_NUM = "border-b border-ink py-1.5 pl-4 text-right font-semibold";

const KINDS: { kind: GameKind; name: string }[] = [
  { kind: "map", name: "Map games" },
  { kind: "flags", name: "Flag games" },
  { kind: "shapes", name: "Shape games" },
];

/** How many rows of a board are shown. The player's own row is shown wherever it stands. */
const SHOWN = 50;

const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Which leaderboard is shown. */
type Choice = { board: Board; slug: string; period: Period };

/**
 * One leaderboard at a time: of one game on one map, for this week, this
 * month or all time. Which one is in the address, so a board can be linked.
 */
export default function Leaderboard() {
  const params = useSearchParams();
  // The page left behind stays in the document, hidden: ids and the name of
  // the boxes cannot be fixed ones.
  const id = useId();

  const game = params.get("game");
  const map = params.get("map");
  const time = params.get("period");
  /** The board the address names. */
  const named: Choice = {
    board: isBoard(game) ? game : "find",
    slug: map && AREA_BY_SLUG.has(map) ? map : "world",
    period: isPeriod(time) ? time : "week",
  };
  const address = boardPath(named.board, named.slug, named.period);

  // A choice just made is shown at once, not when the address has caught up
  // with it: until then a box that was ticked would be unticked again for a
  // moment. It holds for as long as the address is the one it was made at,
  // and is forgotten once the address has moved on: from then on the address
  // is what is shown, also when it comes back to where it was.
  const [picked, setPicked] = useState<{ choice: Choice; at: string } | null>(null);
  if (picked && picked.at !== address) setPicked(null);
  const { board, slug, period } = picked && picked.at === address ? picked.choice : named;

  function show(next: Partial<Choice>) {
    const choice = { board, slug, period, ...next };
    setPicked({ choice, at: address });
    // The address is changed here in the browser. Going through the router
    // would ask the server for a page that is the same for every board.
    window.history.replaceState(null, "", boardPath(choice.board, choice.slug, choice.period));
  }

  const area = AREA_BY_SLUG.get(slug)!;
  const info = GAME_BY_ID[partsOf(board).game];

  return (
    <>
      <div className="mb-10 grid gap-y-3 text-sm">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <label htmlFor={`${id}-game`} className="font-semibold sm:w-28">
            Game
          </label>
          <select
            id={`${id}-game`}
            value={board}
            onChange={(event) => show({ board: event.target.value as Board })}
            className={SELECT}
          >
            {KINDS.map(({ kind, name }) => (
              <optgroup key={kind} label={name}>
                {GAMES.filter((g) => g.kind === kind).flatMap((g) => {
                  const easy = easyStoreOf(g.id);
                  return [g.id, ...(easy ? [easy] : [])].map((b) => (
                    <option key={b} value={b}>
                      {boardTitle(b)}
                    </option>
                  ));
                })}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <label htmlFor={`${id}-map`} className="font-semibold sm:w-28">
            Map
          </label>
          <select
            id={`${id}-map`}
            value={slug}
            onChange={(event) => show({ slug: event.target.value })}
            className={SELECT}
          >
            {/* The whole world leads, as on the front page. */}
            {[...GROUPS]
              .sort((a, b) => Number(b.id === "world") - Number(a.id === "world"))
              .map((group) => (
                <optgroup key={group.id} label={group.name}>
                  {AREAS.filter((a) => a.group === group.id).map((a) => (
                    <option key={a.slug} value={a.slug}>
                      {a.name} ({countriesOf(a).length})
                    </option>
                  ))}
                </optgroup>
              ))}
          </select>
        </div>
        <div
          role="radiogroup"
          aria-labelledby={`${id}-period`}
          className="flex flex-wrap items-center gap-x-6 gap-y-2"
        >
          <span id={`${id}-period`} className="font-semibold sm:w-28">
            Played
          </span>
          {PERIODS.map((p) => (
            <label
              key={p.id}
              className="flex cursor-pointer items-center gap-2 hover:underline hover:underline-offset-2"
            >
              <TickBox
                type="radio"
                name={id}
                checked={p.id === period}
                onChange={() => show({ period: p.id })}
              />
              {p.label}
            </label>
          ))}
        </div>
      </div>

      <SheetSection
        title={area.name}
        note={
          <>
            {boardTitle(board)}, {PERIODS.find((p) => p.id === period)!.words}.{" "}
            <Link href={`${info.playPath}/${slug}`} className={`text-ink ${LINK}`}>
              Play this map
            </Link>
          </>
        }
      >
        {/* A board of its own each time, so one board's rows never stand under another's name. */}
        <Rows key={`${board} ${slug} ${period}`} board={board} slug={slug} period={period} />
        <p className="mt-6 max-w-2xl text-sm text-muted">
          A player’s best round of the whole map counts: the most countries on the first try, then
          the shortest time. Training and practice rounds do not count. Weeks begin on Monday and
          months on the 1st, at 00:00 UTC.
        </p>
      </SheetSection>
    </>
  );
}

function Rows({ board, slug, period }: { board: Board; slug: string; period: Period }) {
  const account = useAccount();
  // Whose row is marked depends on who is signed in, so the board is read again when that changes.
  const reader = account.status === "in" ? account.userId : account.status;
  const [page, setPage] = useState<BoardPage | "failed" | null>(null);

  useEffect(() => {
    // Not before it is known who is asking: the answer would be thrown away.
    if (reader === "loading" || reader === "off") return;
    let alive = true;
    readBoard(board, slug, period, SHOWN).then(
      (next) => {
        if (alive) setPage(next);
      },
      () => {
        if (alive) setPage("failed");
      },
    );
    return () => {
      alive = false;
    };
  }, [board, slug, period, reader]);

  if (page === "failed") {
    return <p className="text-sm font-medium text-bad">The leaderboard could not be loaded.</p>;
  }
  if (!page) return <p className="text-sm text-muted">Fetching the leaderboard…</p>;

  const mine = page.rows.find((row) => row.me);
  const words = PERIODS.find((p) => p.id === period)!.words;

  return (
    <>
      {page.rows.length === 0 ? (
        <p className="text-sm">
          {period === "all"
            ? "Nobody has finished this map yet."
            : `Nobody has finished this map ${words}.`}
        </p>
      ) : (
        <table className="w-full max-w-3xl border-collapse text-sm tabular-nums">
          <thead>
            <tr>
              <th scope="col" className={`${TH} w-12`}>
                <span className="sr-only">Place</span>
              </th>
              <th scope="col" className={TH}>
                Player
              </th>
              <th scope="col" className={TH_NUM}>
                First try
              </th>
              <th scope="col" className={TH_NUM}>
                Time
              </th>
              <th scope="col" className={`${TH_NUM} hidden sm:table-cell`}>
                Played
              </th>
            </tr>
          </thead>
          <tbody>
            {page.rows.map((row, i) => {
              // The player's own row, when it stands below the ones shown, comes after a gap.
              const gap = row.me && i > 0 && row.rank > SHOWN;
              const cell = `border-b py-1.5 ${row.me ? "border-ink bg-ink text-paper" : "border-line"}`;
              return (
                <tr key={row.username} className={gap ? "border-t-4 border-double border-ink" : undefined}>
                  <td className={`${cell} pl-1 pr-4`}>{row.rank}</td>
                  <th scope="row" className={`${cell} pr-4 text-left font-semibold`}>
                    {row.username}
                    {row.me && <span className="font-normal"> (you)</span>}
                  </th>
                  <td className={`${cell} whitespace-nowrap pl-4 text-right`}>
                    {row.first} of {row.total}
                  </td>
                  <td className={`${cell} pl-4 pr-1 text-right sm:pr-0`}>{formatTime(row.ms)}</td>
                  <td className={`${cell} hidden whitespace-nowrap pl-4 pr-1 text-right sm:table-cell`}>
                    {DAY.format(new Date(row.playedAt))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      <p className="mt-3 text-sm tabular-nums">
        {page.players > 0 && (
          <>
            {page.players} {page.players === 1 ? "player" : "players"}.{" "}
          </>
        )}
        {account.status === "out" && (
          <>
            <Link href="/account" className={LINK}>
              Sign in
            </Link>{" "}
            to appear here.
          </>
        )}
        {account.status === "in" && account.username === null && (
          <>
            <Link href="/account" className={LINK}>
              Choose a username
            </Link>{" "}
            to appear here.
          </>
        )}
        {account.status === "in" && account.username && !mine && (
          <>You have no round of this whole map {period === "all" ? "yet" : words}.</>
        )}
      </p>
    </>
  );
}
