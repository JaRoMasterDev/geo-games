// The games on offer. All are played on the same set of maps.

export type GameId = "find" | "nameit" | "name";

export type GameInfo = {
  id: GameId;
  title: string;
  summary: string;
  /** How another game's results panel offers this one for the same map. */
  invite: string;
  /** Search title and description of the game's map list. */
  indexTitle: string;
  indexDescription: string;
  /** Search title and description of the game on one map with `count` countries. */
  mapTitle: (map: string, count: number) => string;
  mapDescription: (map: string, count: number) => string;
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
    indexTitle: "",
    indexDescription: "",
    mapTitle: (map, count) => `${map} map quiz: find the ${count} countries`,
    mapDescription: (map, count) =>
      `${map}: find all ${count} countries on a blank map. A free geography quiz with hints, a timer and a practice round for the ones you miss.`,
    indexPath: "/",
    playPath: "/play",
  },
  {
    id: "nameit",
    title: "Name it",
    summary: "One country is highlighted. Type its name.",
    invite: "Name them one at a time",
    indexTitle: "Name it: which country is marked on the map?",
    indexDescription:
      "A free map quiz: one country at a time is marked on a blank map and you type its name. Play a single region, a continent or the whole world.",
    mapTitle: (map) => `${map} map quiz: name the marked country`,
    mapDescription: (map, count) =>
      `${map}: one of its ${count} countries is marked on the map at a time, and you type its name. A free geography quiz with hints and a practice round.`,
    indexPath: "/name-it",
    playPath: "/name-it",
  },
  {
    id: "name",
    title: "Name them all",
    summary: "Type every country you can think of. Each one appears on the map.",
    invite: "Name them all from memory",
    indexTitle: "Name them all: list every country from memory",
    indexDescription:
      "A free geography quiz: type the name of every country you can think of and watch each one appear on the map. Play a single region, a continent or the whole world.",
    mapTitle: (map, count) => `${map} quiz: name all ${count} countries`,
    mapDescription: (map, count) =>
      `${map}: type the names of all ${count} countries from memory and watch them appear on the map. A free geography quiz against the clock.`,
    indexPath: "/name",
    playPath: "/name",
  },
];

export const GAME_BY_ID = Object.fromEntries(GAMES.map((g) => [g.id, g])) as Record<
  GameId,
  GameInfo
>;
