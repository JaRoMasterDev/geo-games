// The games on offer. All are played on the same set of maps.

/** Where the source code lives. The AGPL asks that people using the site can get it. */
export const SOURCE_URL = "https://github.com/JaRoMasterDev/geo-games";

export type GameId = "find" | "nameit" | "name";

export type GameInfo = {
  id: GameId;
  title: string;
  summary: string;
  /** How another game's results panel offers this one for the same map. */
  invite: string;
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
    invite: "Find them on this map",
    indexPath: "/",
    playPath: "/play",
  },
  {
    id: "nameit",
    title: "Name it",
    summary: "One country is highlighted. Type its name.",
    invite: "Name them one at a time",
    indexPath: "/name-it",
    playPath: "/name-it",
  },
  {
    id: "name",
    title: "Name them all",
    summary: "Type every country you can think of. Each one appears on the map.",
    invite: "Name them all from memory",
    indexPath: "/name",
    playPath: "/name",
  },
];

export const GAME_BY_ID = Object.fromEntries(GAMES.map((g) => [g.id, g])) as Record<
  GameId,
  GameInfo
>;
