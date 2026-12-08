import { AREAS, AREA_BY_SLUG, countriesOf } from "@/lib/countries";
import { GAMES } from "@/lib/games";
import { shareImage } from "@/lib/shareImage";

// The picture shown when a link to one game on one map is shared: the name of
// the map and what the game asks, above the map itself. All of them are drawn
// at build time; lib/site.ts points the pages here.

export function generateStaticParams() {
  return GAMES.flatMap((game) => AREAS.map((area) => ({ game: game.id, area: area.slug })));
}

export async function GET(_request: Request, { params }: RouteContext<"/share/[game]/[area]">) {
  const { game: id, area: slug } = await params;
  const game = GAMES.find((g) => g.id === id);
  const area = AREA_BY_SLUG.get(slug);
  if (!game || !area) return new Response("Not found", { status: 404 });
  return shareImage(area, area.name, game.shareLine(countriesOf(area).length));
}
