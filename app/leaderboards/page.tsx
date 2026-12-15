import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { pageMetadata } from "@/lib/site";
import { ONLINE } from "@/lib/supabase";
import { Sheet } from "../_components/Sheet";
import Leaderboard from "./Leaderboard";

export const metadata: Metadata = pageMetadata({
  path: "/leaderboards",
  title: "Leaderboards",
  description:
    "The best rounds of every game on every map: this week, this month and of all time. Most countries on the first try, then the fastest time.",
});

export default function LeaderboardsPage() {
  // A copy of the site without Supabase has no leaderboards.
  if (!ONLINE) notFound();
  return (
    <Sheet title="Leaderboards">
      {/* Which board is shown is in the address, which is only known in the browser. */}
      <Suspense fallback={null}>
        <Leaderboard />
      </Suspense>
    </Sheet>
  );
}
