import { topOfBoard } from "@/lib/boardTop";
import type { GameId } from "@/lib/games";
import BoardNoteList from "./BoardNoteList";

/** How many players the note names. */
const SHOWN = 3;

/**
 * A note for the margin of the map list: the best three of one game on one
 * map this week, or of all time while nobody has finished it this week. It is
 * in the page as sent to everybody, read by the server every few minutes, so
 * no browser asks the database for it. Nothing on a site without accounts, or
 * when the board could not be read.
 */
export default async function BoardNote({
  game,
  slug,
  className = "",
}: {
  game: GameId;
  slug: string;
  className?: string;
}) {
  let period: "week" | "all" = "week";
  let top = await topOfBoard(game, false, slug, period, SHOWN);
  if (top && top.rows.length === 0) {
    period = "all";
    top = await topOfBoard(game, false, slug, period, SHOWN);
  }
  if (!top) return null;
  return (
    <BoardNoteList
      game={game}
      slug={slug}
      period={period}
      // Players level with the third are given too: the note stays at three.
      rows={top.rows.slice(0, SHOWN)}
      className={className}
    />
  );
}
