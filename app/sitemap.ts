import type { MetadataRoute } from "next";
import { AREAS } from "@/lib/countries";
import { GAMES } from "@/lib/games";
import { HAS_OPERATOR, LEGAL_PATHS } from "@/lib/operator";
import { SITE_URL } from "@/lib/site";
import { ONLINE } from "@/lib/supabase";

/** Every page: the map list of each game, each game on each map, and the leaderboards. */
export default function sitemap(): MetadataRoute.Sitemap {
  const games = GAMES.flatMap((game) => [
    {
      url: `${SITE_URL}${game.indexPath === "/" ? "" : game.indexPath}`,
      changeFrequency: "monthly" as const,
      priority: game.indexPath === "/" ? 1 : 0.8,
    },
    ...AREAS.map((area) => ({
      url: `${SITE_URL}${game.playPath}/${area.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ]);
  // The leaderboards, on a site that has them. The account page is not for search engines.
  const boards = ONLINE
    ? [{ url: `${SITE_URL}/leaderboards`, changeFrequency: "daily" as const, priority: 0.5 }]
    : [];
  // The privacy notice and the terms, on a site that says who runs it. The
  // legal notice is not for search engines.
  const legal = HAS_OPERATOR
    ? [LEGAL_PATHS.privacy, ...(ONLINE ? [LEGAL_PATHS.terms] : [])].map((path) => ({
        url: `${SITE_URL}${path}`,
        changeFrequency: "yearly" as const,
        priority: 0.2,
      }))
    : [];
  return [...games, ...boards, ...legal];
}
