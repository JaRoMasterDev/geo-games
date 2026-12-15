"use client";

import Link from "next/link";
import { useAccount } from "@/lib/account";

const LINK = "underline underline-offset-2 hover:no-underline";

/**
 * The line at the top of a page: the way to the leaderboards and to the
 * account. The link to the account says one of three things: "Sign in" to
 * somebody who is not signed in, the username to a player who has one, and
 * "Account" to a player who has not chosen one yet, or whose name could not
 * be read. Nothing on a site without accounts.
 */
export default function AccountLine() {
  const account = useAccount();
  if (account.status === "off") return null;
  const label =
    account.status === "out"
      ? "Sign in"
      : account.status === "in" && account.username
        ? account.username
        : "Account";
  return (
    <p className="flex flex-wrap items-baseline justify-end gap-x-6 gap-y-1 pt-4 text-sm">
      <Link href="/leaderboards" className={LINK}>
        Leaderboards
      </Link>
      <Link
        href="/account"
        // Until it is known who is signed in, the link keeps its place and
        // says nothing: it is in the page as sent to everybody, and any word
        // there would be the wrong one for somebody.
        className={`${LINK} font-semibold ${account.status === "loading" ? "invisible" : ""}`}
      >
        {label}
      </Link>
    </p>
  );
}
