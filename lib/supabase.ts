// The site's connection to Supabase, where accounts, rounds and leaderboards
// live. All of it is optional: without the two variables below the site is
// what it was before accounts, and nothing here is ever loaded.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Whether this copy of the site has accounts at all. */
export const ONLINE = URL !== "" && KEY !== "";

/**
 * Whether Supabase is the stack on this machine (`npx supabase start`). Only
 * there can the test players of supabase/seed.sql sign in.
 */
export const LOCAL_STACK = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(URL);

/** Where the browser keeps the session. Its presence says someone may be signed in. */
export const SESSION_KEY = "geo-games.session.v1";

export type Client = SupabaseClient<Database>;

let client: Promise<Client> | null = null;

/**
 * The one client, made on first use. Only in the browser, and only where
 * `ONLINE` holds. The library is fetched then and not before, so pages stay
 * as light as they were for everyone who is not signed in.
 */
export function supabase(): Promise<Client> {
  if (!client) {
    const made = import("@supabase/supabase-js").then(({ createClient }) =>
      createClient<Database>(URL, KEY, {
        auth: {
          // Google sends the player back with a code in the address, which the
          // client trades for a session as it starts.
          flowType: "pkce",
          storageKey: SESSION_KEY,
        },
      }),
    );
    client = made;
    // A library that could not be fetched is fetched again the next time it is needed.
    made.catch(() => {
      if (client === made) client = null;
    });
  }
  return client;
}

/**
 * A client for the site's own server, where `ONLINE` holds: it is nobody's,
 * keeps no session, and may read what anybody may read. Made anew each time,
 * which costs nothing: it opens no connection until it is asked something.
 */
export async function publicClient(): Promise<Client> {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient<Database>(URL, KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
