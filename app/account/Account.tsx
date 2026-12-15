"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  deleteAccount,
  retryUsername,
  setUsername,
  signInTestPlayer,
  signInWithGoogle,
  signOut,
  useAccount,
  type UsernameResult,
} from "@/lib/account";
import { formatTime } from "@/lib/best";
import { AREAS, AREA_BY_SLUG, COUNTRY_BY_ID } from "@/lib/countries";
import {
  BOARDS,
  boardPath,
  boardTitle,
  readCountries,
  readHistory,
  readTotals,
  type CountryTally,
  type HistoryRow,
  type Totals,
} from "@/lib/rounds";
import { HAS_OPERATOR, LEGAL_PATHS } from "@/lib/operator";
import { LOCAL_STACK } from "@/lib/supabase";
import { TEST_PLAYERS } from "@/lib/testPlayers";
import { swatch } from "../_components/mapClient";
import { SheetSection } from "../_components/Sheet";

const LINK = "underline underline-offset-2 hover:no-underline";
const BUTTON = "h-11 border border-ink px-4 text-left text-sm font-semibold hover:bg-tint";
const BUTTON_INK = "h-11 border border-ink bg-ink px-4 text-left text-sm font-semibold text-paper";

/** A column of a table that holds words, and one that holds numbers. */
const TH = "border-b border-ink py-1.5 pr-4 text-left font-semibold";
const TH_NUM = "border-b border-ink py-1.5 pl-4 text-right font-semibold";
const TD = "border-b border-line py-1.5 pr-4";
const TD_NUM = "border-b border-line py-1.5 pl-4 text-right";

/** The account page: signing in, or the player's name, stats, history and data. */
export default function Account() {
  const account = useAccount();
  const params = useSearchParams();
  const router = useRouter();
  // The Supabase client takes the code out of the address once it has traded
  // it for a session, but behind the router's back, which would put it there
  // again later. Told here, the router forgets it too.
  const spent = account.status === "in" && (params.has("code") || params.has("error"));
  useEffect(() => {
    if (spent) router.replace("/account", { scroll: false });
  }, [spent, router]);

  if (account.status === "off") return null;
  if (account.status === "loading") {
    return <p className="border-t-2 border-ink py-4 text-sm text-muted">Looking for your account…</p>;
  }
  if (account.status === "out") return <SignedOut />;
  // Another player signing in starts the page over.
  return <SignedIn key={account.userId} username={account.username} />;
}

/** What an account keeps, in the words used wherever the page says so. */
function WhatIsKept() {
  return (
    <div className="max-w-2xl space-y-2 text-sm leading-relaxed">
      <p>
        While you are signed in, every round of a whole map and every training round you finish is
        kept: the game, the map, when you played, how long it took, and how each country went.
        Practice rounds are not kept. Only you can read your rounds.
      </p>
      <p>
        The leaderboards show your username next to your best round of each game on each map, and
        nothing else about you.
      </p>
      <p>
        Signing in with Google passes on the email address, name and picture of your Google
        account. They are stored with the account so that you can sign in again, and are shown to
        nobody. Deleting the account removes them, your username and all of your rounds.
      </p>
      <p>
        One thing outlasts an account: if it was taken off the leaderboards, for made-up results
        say, a fingerprint of the Google account is kept, from which nothing about it can be read
        back. An account made with the same Google account then stays off them.
      </p>
      {HAS_OPERATOR && (
        <p>
          All of it, with who is involved and what your rights are, is in the{" "}
          <Link href={LEGAL_PATHS.privacy} className={LINK}>
            privacy notice
          </Link>
          .
        </p>
      )}
    </div>
  );
}

/**
 * Whether the address says that signing in went wrong: Google sends the
 * player back with an error in it, or with a code that then could not be
 * traded for a session, which is why this is only asked for somebody who is
 * signed out. Read from the address itself, not from the router, which does
 * not hear of it when the Supabase client takes a code out. Only in the browser.
 */
function cameBackFailed(): boolean {
  const params = new URLSearchParams(window.location.search);
  return params.has("error") || params.has("code");
}

function SignedOut() {
  const router = useRouter();
  // Never rendered on the server: there, nobody is known to be signed out.
  const [failed, setFailed] = useState(cameBackFailed);
  const [busy, setBusy] = useState(false);
  const shown = useRef(false);

  // The address is tidied, so that a page loaded from it again does not say so again.
  useEffect(() => {
    if (cameBackFailed()) router.replace("/account", { scroll: false });
  }, [router]);

  // Nor is it said on a later visit: a page that is left stays as it was,
  // hidden, and would still say it when it is shown again. Whether it was
  // left is looked at a moment later, because in development every effect is
  // undone and done again at once.
  useEffect(() => {
    shown.current = true;
    return () => {
      shown.current = false;
      setTimeout(() => {
        if (!shown.current) setFailed(false);
      }, 0);
    };
  }, []);

  // Back from Google's page with the Back button, the browser may show this
  // page as it was left, the button still switched off.
  useEffect(() => {
    function onShow(event: PageTransitionEvent) {
      if (event.persisted) setBusy(false);
    }
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  async function run(signIn: () => Promise<boolean>) {
    setBusy(true);
    setFailed(false);
    let ok = false;
    try {
      ok = await signIn();
    } catch {
      // Told below, like any other failure.
    }
    // On success the page changes by itself: to Google, or to the account.
    if (!ok) {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <>
      <SheetSection title="Sign in" note="With your Google account.">
        <p className="max-w-2xl text-lg leading-snug">
          With an account, the rounds you finish are kept. You get a history, stats down to each
          country, and a place on the leaderboards under a name you choose.
        </p>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          The games are the same without one, and then nothing leaves your browser.
        </p>
        <div className="mt-5 flex flex-col items-start gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => run(signInWithGoogle)}
            className={BUTTON_INK}
          >
            Sign in with Google
          </button>
          {failed && (
            <p className="text-sm font-medium text-bad" role="status">
              Signing in did not work. Try again.
            </p>
          )}
          {HAS_OPERATOR && (
            <p className="max-w-2xl text-sm text-muted">
              An account comes with{" "}
              <Link href={LEGAL_PATHS.terms} className={`text-ink ${LINK}`}>
                terms of use
              </Link>
              , which you accept by signing in. What happens with your data is in the{" "}
              <Link href={LEGAL_PATHS.privacy} className={`text-ink ${LINK}`}>
                privacy notice
              </Link>
              .
            </p>
          )}
        </div>
        {LOCAL_STACK && (
          <div className="mt-8 max-w-2xl border-t border-line pt-3">
            <p className="text-sm text-muted">
              Test players of the local Supabase stack. This part is not on the hosted site.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TEST_PLAYERS.map((player) => (
                <button
                  key={player.email}
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => signInTestPlayer(player.email))}
                  className={BUTTON}
                >
                  Sign in as {player.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </SheetSection>
      <SheetSection title="What is kept">
        <WhatIsKept />
      </SheetSection>
    </>
  );
}

function SignedIn({ username }: { username: string | null | undefined }) {
  return (
    <>
      <SheetSection
        title="Username"
        note={
          username === null
            ? "Choose one to appear on the leaderboards."
            : "The name on the leaderboards."
        }
      >
        {username === undefined ? (
          // Not the form: it would offer to choose a name to somebody who may have one.
          <div className="flex flex-col items-start gap-2 text-sm">
            <p className="font-medium text-bad" role="status">
              Your username could not be loaded.
            </p>
            <button type="button" onClick={retryUsername} className={BUTTON}>
              Try again
            </button>
          </div>
        ) : (
          <UsernameForm username={username} />
        )}
      </SheetSection>
      <Stats />
      <History />
      <SheetSection title="Your data">
        <WhatIsKept />
        <Leave />
      </SheetSection>
    </>
  );
}

const USERNAME_SAYS: Record<UsernameResult, string> = {
  saved: "Saved.",
  taken: "That name is taken.",
  malformed: "A name has 3 to 20 letters, digits or underscores.",
  failed: "That did not work. Try again.",
};

function UsernameForm({ username }: { username: string | null }) {
  // The page left behind stays in the document, hidden, so the id cannot be a fixed one.
  const id = useId();
  const [draft, setDraft] = useState(username ?? "");
  const [result, setResult] = useState<UsernameResult | "saving" | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setResult("saving");
    setResult(await setUsername(draft));
  }

  return (
    <form onSubmit={submit} className="text-sm">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <label htmlFor={id} className="sr-only">
          Username
        </label>
        <input
          id={id}
          type="text"
          value={draft}
          maxLength={20}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={`${id}-rule ${id}-says`}
          onChange={(event) => {
            setDraft(event.target.value);
            setResult(null);
          }}
          className="h-11 w-64 max-w-full border-b-2 border-ink bg-transparent px-1 text-2xl font-semibold outline-none focus:shadow-[0_2px_0_0_var(--ink)]"
        />
        <button
          type="submit"
          disabled={result === "saving" || draft.trim() === "" || draft.trim() === username}
          className={`${BUTTON_INK} disabled:border-line disabled:bg-transparent disabled:text-muted`}
        >
          {username ? "Change" : "Choose"}
        </button>
      </div>
      <p id={`${id}-rule`} className="mt-2 text-muted">
        3 to 20 letters, digits or underscores. You can change it later.
      </p>
      <p id={`${id}-says`} className="mt-1 h-5" role="status" aria-live="polite">
        {result && result !== "saving" && (
          <span className={result === "saved" ? "bg-ink px-1 text-paper" : "font-medium text-bad"}>
            {USERNAME_SAYS[result]}
          </span>
        )}
      </p>
    </form>
  );
}

/** What a reader function gave, once it has: `null` before, and "failed" if it could not. */
function useRead<T>(read: () => Promise<T>): T | "failed" | null {
  const [value, setValue] = useState<T | "failed" | null>(null);
  // Runs again each time the page is shown after it was left, so what is
  // read is never older than the last round played.
  useEffect(() => {
    let alive = true;
    read().then(
      (data) => {
        if (alive) setValue(data);
      },
      () => {
        if (alive) setValue("failed");
      },
    );
    return () => {
      alive = false;
    };
  }, [read]);
  return value;
}

/** Hours and minutes for a long time, minutes and seconds for a short one. */
function formatLong(ms: number): string {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 60) return formatTime(ms);
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")} min`;
}

function percent(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–";
}

const MAP_ORDER = new Map(AREAS.map((area, i) => [area.slug, i]));

function Stats() {
  const totals = useRead(readTotals);
  const countries = useRead(readCountries);

  if (totals === "failed" || countries === "failed") {
    return (
      <SheetSection title="Stats">
        <p className="text-sm font-medium text-bad">Your stats could not be loaded.</p>
      </SheetSection>
    );
  }
  if (!totals || !countries) {
    return (
      <SheetSection title="Stats">
        <p className="text-sm text-muted">Adding up your rounds…</p>
      </SheetSection>
    );
  }
  if (totals.length === 0) {
    return (
      <SheetSection title="Stats">
        <p className="max-w-2xl text-sm">
          No rounds yet. Finish a round of{" "}
          <Link href="/" className={LINK}>
            any map
          </Link>{" "}
          while you are signed in, and it is counted here.
        </p>
      </SheetSection>
    );
  }

  const sum = (pick: (t: Totals) => number) => totals.reduce((n, t) => n + pick(t), 0);
  const whole = sum((t) => t.rounds);
  const training = sum((t) => t.training);
  const asked = sum((t) => t.asked);
  const first = sum((t) => t.first);
  const perfect = totals.filter((t) => t.best && t.best.first === t.best.total).length;
  const lines: [string, string][] = [
    ["Rounds of a whole map", String(whole)],
    ["Training rounds", String(training)],
    ["Time played", formatLong(sum((t) => t.ms))],
    ["Countries asked", String(asked)],
    ["Got on the first try", `${first} (${percent(first, asked)})`],
    ["Maps with every country on the first try", String(perfect)],
  ];

  return (
    <>
      <SheetSection title="Stats" note="From every round kept for you.">
        <dl className="max-w-md text-sm tabular-nums">
          {lines.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 border-b border-line py-1.5">
              <dt>{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </SheetSection>
      <SheetSection title="By game and map" note="The map’s name leads to its leaderboard.">
        <ByBoard totals={totals} />
      </SheetSection>
      <SheetSection
        title="To practise"
        note="Countries you did not get on the first try, the ones that went wrong most often first."
      >
        <ToPractise countries={countries} />
      </SheetSection>
    </>
  );
}

function ByBoard({ totals }: { totals: Totals[] }) {
  const boards = BOARDS.filter((board) => totals.some((t) => t.board === board));
  return (
    <table className="w-full max-w-3xl border-collapse text-sm tabular-nums">
      <thead>
        <tr>
          <th scope="col" className={TH}>
            Map
          </th>
          <th scope="col" className={TH_NUM}>
            Rounds
          </th>
          <th scope="col" className={TH_NUM}>
            First try
          </th>
          <th scope="col" className={TH_NUM}>
            Best
          </th>
        </tr>
      </thead>
      {boards.map((board) => (
        <tbody key={board}>
          <tr>
            <th
              scope="colgroup"
              colSpan={4}
              className="pb-1 pt-4 text-left font-stretch-condensed text-xl font-extrabold leading-none"
            >
              {boardTitle(board)}
            </th>
          </tr>
          {totals
            .filter((t) => t.board === board)
            .sort((a, b) => (MAP_ORDER.get(a.slug) ?? 0) - (MAP_ORDER.get(b.slug) ?? 0))
            .map((t) => (
              <tr key={t.slug}>
                <th scope="row" className={`${TD} text-left font-normal`}>
                  <Link href={boardPath(board, t.slug, "all")} className={LINK}>
                    {AREA_BY_SLUG.get(t.slug)?.name ?? t.slug}
                  </Link>
                </th>
                <td className={TD_NUM}>
                  {t.rounds}
                  {t.training > 0 && <span className="text-muted"> + {t.training} training</span>}
                </td>
                <td className={TD_NUM}>{percent(t.first, t.asked)}</td>
                <td className={TD_NUM}>
                  {t.best ? (
                    <span
                      className={t.best.first === t.best.total ? "bg-ink px-1 text-paper" : undefined}
                    >
                      {t.best.first} of {t.best.total} in {formatTime(t.best.ms)}
                    </span>
                  ) : (
                    <span className="text-muted">–</span>
                  )}
                </td>
              </tr>
            ))}
        </tbody>
      ))}
    </table>
  );
}

/** How many countries the list shows before it is asked for all of them. */
const PRACTISE_SHOWN = 12;

function ToPractise({ countries }: { countries: CountryTally[] }) {
  const [all, setAll] = useState(false);
  const wrong = countries
    .filter((c) => c.later + c.missed > 0 && COUNTRY_BY_ID.has(c.id))
    .sort(
      (a, b) =>
        (b.later + b.missed) / b.asked - (a.later + a.missed) / a.asked ||
        b.missed - a.missed ||
        b.asked - a.asked,
    );
  if (wrong.length === 0) {
    return <p className="text-sm">Every country you were asked, you got on the first try.</p>;
  }
  const shown = all ? wrong : wrong.slice(0, PRACTISE_SHOWN);
  const tiers = [
    ["first", "First try"],
    ["later", "With help"],
    ["missed", "Not guessed"],
  ] as const;
  return (
    <>
      <table className="w-full max-w-3xl border-collapse text-sm tabular-nums">
        <thead>
          <tr>
            <th scope="col" className={TH}>
              Country
            </th>
            <th scope="col" className={TH_NUM}>
              Asked
            </th>
            {tiers.map(([tier, label]) => (
              <th key={tier} scope="col" className={TH_NUM}>
                {/* The same three marks as on the map and under a finished round. */}
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 border border-ink" style={swatch("var(--ink)", tier)} />
                  <span className="sr-only sm:not-sr-only">{label}</span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((c) => (
            <tr key={c.id}>
              <th scope="row" className={`${TD} text-left font-normal`}>
                {COUNTRY_BY_ID.get(c.id)?.name}
              </th>
              <td className={TD_NUM}>{c.asked}</td>
              <td className={TD_NUM}>{c.first}</td>
              <td className={TD_NUM}>{c.later}</td>
              <td className={TD_NUM}>{c.missed}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {wrong.length > PRACTISE_SHOWN && !all && (
        <button type="button" onClick={() => setAll(true)} className={`mt-4 ${BUTTON}`}>
          Show all {wrong.length}
        </button>
      )}
    </>
  );
}

/** How many rounds the history fetches at a time. */
const HISTORY_PAGE = 20;

const WHEN = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function History() {
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  /** Whether the last fetch came back full, so that there may be more. */
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  /** Counts the times the page was shown, so that rows asked for on an earlier one are not added to this one's. */
  const visit = useRef(0);

  // From the newest again each time the page is shown.
  useEffect(() => {
    let alive = true;
    visit.current++;
    readHistory(0, HISTORY_PAGE).then(
      (first) => {
        if (!alive) return;
        setRows(first);
        setMore(first.length === HISTORY_PAGE);
        setFailed(false);
      },
      () => {
        if (alive) setFailed(true);
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  async function showMore() {
    if (!rows) return;
    const mine = visit.current;
    setBusy(true);
    try {
      const next = await readHistory(rows.length, HISTORY_PAGE);
      if (visit.current === mine) {
        // A round played meanwhile shifts the list: a row that is already there is not added again.
        const have = new Set(rows.map((row) => row.id));
        setRows([...rows, ...next.filter((row) => !have.has(row.id))]);
        setMore(next.length === HISTORY_PAGE);
      }
    } catch {
      if (visit.current === mine) setFailed(true);
    }
    setBusy(false);
  }

  return (
    <SheetSection title="History" note="Your rounds, the newest first.">
      {failed && <p className="text-sm font-medium text-bad">Your rounds could not be loaded.</p>}
      {!rows && !failed && <p className="text-sm text-muted">Fetching your rounds…</p>}
      {rows && rows.length === 0 && <p className="text-sm">No rounds yet.</p>}
      {rows && rows.length > 0 && (
        <table className="w-full max-w-3xl border-collapse text-sm tabular-nums">
          <thead>
            <tr>
              <th scope="col" className={TH}>
                Played
              </th>
              <th scope="col" className={TH}>
                Game and map
              </th>
              <th scope="col" className={TH_NUM}>
                First try
              </th>
              <th scope="col" className={TH_NUM}>
                Time
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className={`${TD} whitespace-nowrap align-top`}>
                  {WHEN.format(new Date(row.playedAt))}
                </td>
                <td className={`${TD} align-top`}>
                  {boardTitle(row.board)}, {AREA_BY_SLUG.get(row.slug)?.name ?? row.slug}
                  {row.scope === "training" && <span className="text-muted"> · training</span>}
                </td>
                <td className={`${TD_NUM} whitespace-nowrap align-top`}>
                  {row.first} of {row.total}
                </td>
                <td className={`${TD_NUM} align-top`}>{formatTime(row.ms)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {rows && more && (
        <button type="button" disabled={busy} onClick={showMore} className={`mt-4 ${BUTTON}`}>
          Show {HISTORY_PAGE} more
        </button>
      )}
    </SheetSection>
  );
}

/** Signing out, and deleting the account, which asks once more first. */
function Leave() {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove() {
    setBusy(true);
    setFailed(false);
    let ok = false;
    try {
      ok = await deleteAccount();
    } catch {
      // Told below, like any other failure.
    }
    // On success the page turns into the one for signing in.
    if (!ok) {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <div className="mt-5 flex flex-col items-start gap-2">
      <button type="button" disabled={busy} onClick={() => void signOut()} className={BUTTON}>
        Sign out
      </button>
      {confirming ? (
        <div className="border border-ink p-3">
          <p className="max-w-md text-sm">
            Delete your account, your username and every round kept for you? This cannot be undone.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={remove} className={BUTTON_INK}>
              Delete it all
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirming(false)}
              className={BUTTON}
            >
              Keep my account
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className={BUTTON}>
          Delete account
        </button>
      )}
      {failed && (
        <p className="text-sm font-medium text-bad" role="status">
          The account could not be deleted. Try again.
        </p>
      )}
    </div>
  );
}
