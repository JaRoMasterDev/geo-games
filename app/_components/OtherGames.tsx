import Link from "next/link";
import { GAMES, GAME_BY_ID, type GameId } from "@/lib/games";

const LINK = "flex h-11 items-center border border-ink px-4 hover:bg-tint";

/**
 * Links from a finished round: the other games of the same kind on this map
 * (map games after a map game, the other flag game after a flag game, the
 * other shape game after a shape game), and back to the map list.
 */
export default function OtherGames({ game, slug }: { game: GameId; slug: string }) {
  const kind = GAME_BY_ID[game].kind;
  return (
    <>
      {GAMES.filter((g) => g.id !== game && g.kind === kind).map((g) => (
        <Link key={g.id} href={`${g.playPath}/${slug}`} className={LINK}>
          {g.invite}
        </Link>
      ))}
      <Link href={GAME_BY_ID[game].indexPath} className={LINK}>
        Choose another map
      </Link>
    </>
  );
}
