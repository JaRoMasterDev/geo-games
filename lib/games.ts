// The games on offer. Both are played on the same set of maps.

export type GameId = "find" | "name";

export type GameInfo = {
  id: GameId;
  title: string;
  summary: string;
  /** Page listing the maps for this game. */
  indexPath: string;
  /** Path prefix of a single map: `${playPath}/${area.slug}`. */
  playPath: string;
};

export const GAMES: GameInfo[] = [
  {
    id: "find",
    title: "Find it",
    summary: "You get a name. Click the country on the map.",
    indexPath: "/",
    playPath: "/play",
  },
  {
    id: "name",
    title: "Name them all",
    summary: "Type every country you can think of. Each one appears on the map.",
    indexPath: "/name",
    playPath: "/name",
  },
];

export const GAME_BY_ID = Object.fromEntries(GAMES.map((g) => [g.id, g])) as Record<
  GameId,
  GameInfo
>;
