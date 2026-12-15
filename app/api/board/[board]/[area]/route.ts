// This week's leaderboard of one game on one map, as far as a browser needs
// it to say where a round would stand: results without names. Asked for when
// a player who is not signed in finishes a round of a whole map. Their result
// is not sent here; the browser does the comparing.

import { boardParts, topOfBoard, type BoardMarks } from "@/lib/boardTop";
import { AREA_BY_SLUG } from "@/lib/countries";

/** As many rows as the database gives of one board. */
const MOST = 100;

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/board/[board]/[area]">,
) {
  const { board, area } = await params;
  const parts = boardParts(board);
  if (!parts || !AREA_BY_SLUG.has(area)) return new Response(null, { status: 404 });

  // On a site without accounts this is `null` as well.
  const top = await topOfBoard(parts.game, parts.easy, area, "week", MOST);
  if (!top) return new Response(null, { status: 404 });

  const body: BoardMarks = {
    players: top.players,
    marks: top.rows.map((row) => [row.first, row.ms]),
  };
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=60" } });
}
