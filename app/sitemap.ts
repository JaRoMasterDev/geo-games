import type { MetadataRoute } from "next";
import { AREAS } from "@/lib/countries";
import { GAMES } from "@/lib/games";
import { SITE_URL } from "@/lib/site";

/** Every page: the map list of each game, and each game on each map. */
export default function sitemap(): MetadataRoute.Sitemap {
  return GAMES.flatMap((game) => [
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
}
