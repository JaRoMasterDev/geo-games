import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { pageMetadata } from "@/lib/site";
import { ONLINE } from "@/lib/supabase";
import { Sheet } from "../_components/Sheet";
import Account from "./Account";

export const metadata: Metadata = {
  ...pageMetadata({
    path: "/account",
    title: "Your account",
    description:
      "Sign in to keep the rounds you play, see your history and stats, and appear on the leaderboards.",
  }),
  // Nothing here is the same for two visitors.
  robots: { index: false },
};

export default function AccountPage() {
  // A copy of the site without Supabase has no accounts.
  if (!ONLINE) notFound();
  return (
    <Sheet title="Account">
      {/* The account is only known in the browser, and so is the address a sign-in comes back to. */}
      <Suspense fallback={null}>
        <Account />
      </Suspense>
    </Sheet>
  );
}
