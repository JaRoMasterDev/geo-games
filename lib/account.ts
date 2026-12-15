"use client";

// Who is signed in, if anyone, and the name they chose. Kept in one place for
// every page, and read with `useAccount`.

import { useSyncExternalStore } from "react";
import { LOCAL_STACK, ONLINE, SESSION_KEY, supabase } from "./supabase";
import { TEST_PASSWORD } from "./testPlayers";

export type Account =
  /** This copy of the site has no accounts. */
  | { status: "off" }
  /** Not known yet: on the server, and in the browser until the session is read. */
  | { status: "loading" }
  | { status: "out" }
  /**
   * `username` is `null` until the player has chosen one, and `undefined`
   * while it could not be read: then nobody knows whether they have one, and
   * they must not be asked to choose.
   */
  | { status: "in"; userId: string; username: string | null | undefined };

const OFF: Account = { status: "off" };
const LOADING: Account = { status: "loading" };
const OUT: Account = { status: "out" };

/** A name as the database takes it: 3 to 20 letters, digits or underscores. */
export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;

/** Where a tab says that the player chose a name, for the other tabs to hear: "<user id> <name>". */
const NAME_KEY = "geo-games.username.v1";

/** How long reading the name may take, and how often it is tried again by itself. */
const NAME_TIMEOUT = 8000;
const NAME_TRIES = 5;

let current: Account = ONLINE ? LOADING : OFF;
let started = false;
const listeners = new Set<() => void>();

function set(next: Account) {
  current = next;
  for (const listener of listeners) listener();
}

/** Whether the browser holds a session, or a sign-in is just coming back from Google. */
function mayBeSignedIn(): boolean {
  try {
    if (window.localStorage.getItem(SESSION_KEY)) return true;
  } catch {
    // No storage, no session.
  }
  const params = new URLSearchParams(window.location.search);
  return params.has("code") || params.has("error");
}

/** The player's name, or `null` if they have none. Throws when it could not be found out. */
async function readUsername(userId: string): Promise<string | null> {
  const client = await supabase();
  const { data, error } = await client
    .from("profiles")
    .select("username")
    .eq("id", userId)
    .abortSignal(AbortSignal.timeout(NAME_TIMEOUT))
    .maybeSingle();
  // An answer that did not come is not the answer "no name".
  if (error) throw error;
  return data?.username ?? null;
}

/** The player the browser's session is of, as last heard from the client. */
let sessionOf: string | null = null;
/** The player whose name is being read, or about to be read again, if one is. */
let readingFor: string | null = null;
/** Counts the readings begun, so that an answer to an earlier one is left alone. */
let reading = 0;
/** Whether a reading is on its way, and the wait before the next one if not. */
let inFlight = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null;

/** Gives up on whatever reading there is: its answer will be ignored. */
function stopReading() {
  reading++;
  inFlight = false;
  readingFor = null;
  if (retryTimer !== null) clearTimeout(retryTimer);
  retryTimer = null;
}

/**
 * Finds out the name of the player who is signed in, and shows them as
 * signed in once it has. If it cannot, they are signed in with a name nobody
 * knows, and it is tried a few more times, each a little later. Takes the
 * place of a reading that is under way.
 */
function loadName(userId: string, attempt = 0) {
  stopReading();
  const mine = reading;
  readingFor = userId;
  inFlight = true;
  readUsername(userId).then(
    (username) => {
      if (reading !== mine) return;
      stopReading();
      if (sessionOf === userId) set({ status: "in", userId, username });
    },
    () => {
      if (reading !== mine) return;
      inFlight = false;
      if (sessionOf !== userId) {
        stopReading();
        return;
      }
      set({ status: "in", userId, username: undefined });
      if (attempt + 1 >= NAME_TRIES) {
        stopReading();
        return;
      }
      retryTimer = setTimeout(
        () => {
          retryTimer = null;
          if (reading === mine && sessionOf === userId) loadName(userId, attempt + 1);
        },
        3000 * (attempt + 1),
      );
    },
  );
}

/**
 * Reads now a name that could not be read, without waiting for the next try.
 * For a button, and for when the network is back.
 */
export function retryUsername(): void {
  if (current.status !== "in" || current.username !== undefined) return;
  if (inFlight) return;
  loadName(current.userId);
}

let following: Promise<void> | null = null;

/**
 * Loads the client and follows the session from then on: signing in and out,
 * here or in another tab. Fails if the client cannot be loaded, and can then
 * be called again.
 */
function listen(): Promise<void> {
  if (!following) {
    const begun = supabase().then((client) => {
      client.auth.onAuthStateChange((_event, session) => {
        const userId = session?.user.id ?? null;
        sessionOf = userId;
        if (!userId) {
          stopReading();
          set(OUT);
          return;
        }
        // Word about a player whose name is being read changes nothing.
        if (readingFor === userId) return;
        if (current.status === "in" && current.userId === userId) {
          // Nor does a refreshed session of the same player, unless their
          // name is still unknown: then this is a moment to ask again.
          if (current.username !== undefined) return;
        } else {
          // Signed in, but not shown as such before the name is known: a
          // player who has one is never asked to choose one.
          set(LOADING);
        }
        stopReading();
        readingFor = userId;
        const mine = reading;
        // Not inside this callback: the client is still busy with the session.
        setTimeout(() => {
          if (reading === mine && sessionOf === userId) loadName(userId);
        }, 0);
      });
    });
    following = begun;
    begun.catch(() => {
      if (following === begun) following = null;
    });
  }
  return following;
}

/** Whether the address carries the code Google sent the player back with. */
function hasCode(): boolean {
  return new URLSearchParams(window.location.search).has("code");
}

/**
 * Follows the session of a visitor who may be signed in. If the client
 * cannot be loaded they count as signed out, so that nothing waits for an
 * answer that is not coming, and it is tried a few more times. Not so while
 * the address holds a code from Google that no client has seen: signed out,
 * the account page would tidy it away, and only the client can use it. Then
 * the answer is waited for until the last try has failed.
 */
function follow(attempt = 0) {
  listen().catch(() => {
    const again = attempt < 3;
    if (current.status === "loading" && !(again && hasCode())) set(OUT);
    if (again) setTimeout(() => follow(attempt + 1), 5000 * (attempt + 1));
  });
}

function start() {
  if (started || !ONLINE) return;
  started = true;

  window.addEventListener("storage", (event) => {
    // Another tab signed in. Once the client is loaded it hears of this
    // itself; before, this is how this tab finds out that it needs one.
    if (event.key === SESSION_KEY && event.newValue) follow();
    // Another tab chose a name for the player who is signed in here too:
    // shown as signed in, or about to be, their name still being read.
    if (event.key === NAME_KEY && event.newValue) {
      const [userId, username] = event.newValue.split(" ");
      if (userId && userId === sessionOf && USERNAME_PATTERN.test(username ?? "")) {
        // The name is known now. A reading of it that is still under way
        // would only bring an older answer, or none.
        stopReading();
        set({ status: "in", userId, username });
      }
    }
  });
  window.addEventListener("online", retryUsername);

  if (mayBeSignedIn()) follow();
  // Nobody is signed in, so the client is not needed yet.
  else set(OUT);
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  start();
  return () => {
    listeners.delete(onChange);
  };
}

/** The account as it is now. "loading" (or "off") during server render. */
export function useAccount(): Account {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => (ONLINE ? LOADING : OFF),
  );
}

/**
 * The account once it is known who is signed in, if anyone: at once when
 * that is known already. For code that is not rendering. Only in the browser.
 */
export function whenKnown(): Promise<Account> {
  start();
  if (current.status !== "loading") return Promise.resolve(current);
  return new Promise((resolve) => {
    const listener = () => {
      if (current.status === "loading") return;
      listeners.delete(listener);
      resolve(current);
    };
    listeners.add(listener);
  });
}

/** Leaves for Google, which sends the player back to the account page. */
export async function signInWithGoogle(): Promise<boolean> {
  try {
    await listen();
    const client = await supabase();
    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/account` },
    });
    return !error;
  } catch {
    return false;
  }
}

/** Signs in a player of supabase/seed.sql. Only a local stack has them. */
export async function signInTestPlayer(email: string): Promise<boolean> {
  if (!LOCAL_STACK) return false;
  try {
    await listen();
    const client = await supabase();
    const { error } = await client.auth.signInWithPassword({ email, password: TEST_PASSWORD });
    return !error;
  } catch {
    return false;
  }
}

/** Signs out in this browser. Other devices stay signed in. */
export async function signOut(): Promise<void> {
  try {
    const client = await supabase();
    await client.auth.signOut({ scope: "local" });
  } catch {
    // Still signed in, and the page says so.
  }
}

export type UsernameResult = "saved" | "taken" | "malformed" | "failed";

/** Chooses the player's name, or changes it. */
export async function setUsername(name: string): Promise<UsernameResult> {
  const wanted = name.trim();
  if (!USERNAME_PATTERN.test(wanted)) return "malformed";
  if (current.status !== "in") return "failed";
  const { userId } = current;
  try {
    const client = await supabase();
    const { data, error } = await client.rpc("set_username", { p_username: wanted });
    if (error) {
      // The database's own words for "that name exists" and "that is no name".
      if (error.code === "23505") return "taken";
      if (error.code === "23514") return "malformed";
      return "failed";
    }
    if (current.status === "in" && current.userId === userId) {
      set({ status: "in", userId, username: data });
    }
    try {
      // For the other tabs, which hear of nothing else that changed.
      window.localStorage.setItem(NAME_KEY, `${userId} ${data}`);
    } catch {
      // They find out when they are loaded again.
    }
    return "saved";
  } catch {
    return "failed";
  }
}

/**
 * Deletes the player's account with everything kept for it, for good. Done
 * by the site's server (app/api/account/route.ts): the browser may not.
 */
export async function deleteAccount(): Promise<boolean> {
  try {
    const client = await supabase();
    const { data } = await client.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return false;
    const response = await fetch("/api/account", {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return false;
    // The session is of a player who no longer exists: forget it here.
    await client.auth.signOut({ scope: "local" }).catch(() => {});
    sessionOf = null;
    stopReading();
    set(OUT);
    return true;
  } catch {
    return false;
  }
}
