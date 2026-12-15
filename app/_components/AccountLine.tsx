"use client";

import Link from "next/link";
import { useAccount } from "@/lib/account";

/**
 * The line at the top of a page, as at the top of a worksheet: a blank for
 * the player's name, which leads to their account, and the way to the
 * leaderboards. Nothing on a site without accounts.
 */
export default function AccountLine() {
  const account = useAccount();
  if (account.status === "off") return null;
  const username = account.status === "in" ? account.username : null;
  return (
    <p className="flex flex-wrap items-baseline justify-end gap-x-6 gap-y-1 pt-4 text-sm">
      <Link href="/leaderboards" className="underline underline-offset-2 hover:no-underline">
        Leaderboards
      </Link>
      <Link href="/account" className="group flex items-baseline gap-2">
        <span className="font-semibold">Name</span>
        <span className="min-w-28 border-b-2 border-ink px-1 font-semibold group-hover:bg-tint">
          {/* An empty blank keeps its height. */}
          {username ?? " "}
        </span>
        {account.status === "out" && (
          <span className="underline underline-offset-2 group-hover:no-underline">Sign in</span>
        )}
        {/* Only a player known to have no name is asked for one, not one whose name could not be read. */}
        {account.status === "in" && account.username === null && (
          <span className="underline underline-offset-2 group-hover:no-underline">Choose one</span>
        )}
      </Link>
    </p>
  );
}
