// The games on offer. All are played on the same set of maps: the map games
// on the map itself, the flag games with the flags of its countries, the shape
// games with their outlines.

export type GameId =
  | "find"
  | "nameit"
  | "name"
  | "flagname"
  | "flagpick"
  | "shapename"
  | "shapepick";

/** What a game is played with. */
export type GameKind = "map" | "flags" | "shapes";

export type GameInfo = {
  id: GameId;
  kind: GameKind;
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
  /** The line under the map's name on the picture shown when the game on one map is shared. */
  shareLine: (count: number) => string;
  /** Page listing the maps for this game. */
  indexPath: string;
  /** Path prefix of a single map: `${playPath}/${area.slug}`. */
  playPath: string;
};

export const GAMES: GameInfo[] = [
  {
    id: "find",
    kind: "map",
    title: "Find it",
    summary: "You get a name or a flag. Click the country on the map.",
    invite: "Find them on this map",
    indexTitle: "",
    indexDescription: "",
    mapTitle: (map, count) => `${map} map quiz: find the ${count} countries`,
    mapDescription: (map, count) =>
      `${map}: find all ${count} countries on a blank map. A free geography quiz with hints, a timer and a practice round for the ones you miss.`,
    shareLine: (count) => `Find it: click each of the ${count} countries on a blank map.`,
    indexPath: "/",
    playPath: "/play",
  },
  {
    id: "nameit",
    kind: "map",
    title: "Name it",
    summary: "One country is highlighted. Type its name.",
    invite: "Name them one at a time",
    indexTitle: "Name it: which country is marked on the map?",
    indexDescription:
      "A free map quiz: one country at a time is marked on a blank map and you type its name. Play a single region, a continent or the whole world.",
    mapTitle: (map) => `${map} map quiz: name the marked country`,
    mapDescription: (map, count) =>
      `${map}: one of its ${count} countries is marked on the map at a time, and you type its name. A free geography quiz with hints and a practice round.`,
    shareLine: (count) => `Name it: one of the ${count} countries is marked, and you type its name.`,
    indexPath: "/name-it",
    playPath: "/name-it",
  },
  {
    id: "name",
    kind: "map",
    title: "Name them all",
    summary: "Type every country you can think of. Each one appears on the map.",
    invite: "Name them all from memory",
    indexTitle: "Name them all: list every country from memory",
    indexDescription:
      "A free geography quiz: type the name of every country you can think of and watch each one appear on the map. Play a single region, a continent or the whole world.",
    mapTitle: (map, count) => `${map} quiz: name all ${count} countries`,
    mapDescription: (map, count) =>
      `${map}: type the names of all ${count} countries from memory and watch them appear on the map. A free geography quiz against the clock.`,
    shareLine: (count) => `Name them all: type all ${count} countries from memory.`,
    indexPath: "/name",
    playPath: "/name",
  },
  {
    id: "flagname",
    kind: "flags",
    title: "Name the flag",
    summary: "You see a flag. Type the country, or pick it from four.",
    invite: "Name their flags",
    indexTitle: "Name the flag: which country does this flag belong to?",
    indexDescription:
      "A free flag quiz: one flag at a time is shown and you type the country it belongs to, with suggestions as you type. An easy mode gives four countries to choose from. Play a single region, a continent or the whole world.",
    mapTitle: (map, count) => `${map} flag quiz: name the country of ${count} flags`,
    mapDescription: (map, count) =>
      `${map}: the flags of its ${count} countries are shown one at a time, and you type the country. A free flag quiz with hints, an easy mode and a practice round.`,
    shareLine: (count) => `Name the flag: ${count} flags, and you type the country of each.`,
    indexPath: "/name-flag",
    playPath: "/name-flag",
  },
  {
    id: "flagpick",
    kind: "flags",
    title: "Pick the flag",
    summary: "You get a name. Pick its flag out of four.",
    invite: "Pick out their flags",
    indexTitle: "Pick the flag: which of four flags is the country's?",
    indexDescription:
      "A free flag quiz: you get the name of a country and pick its flag out of four. Play a single region, a continent or the whole world.",
    mapTitle: (map, count) => `${map} flag quiz: pick the flag of ${count} countries`,
    mapDescription: (map, count) =>
      `${map}: for each of its ${count} countries, pick the right flag out of four. A free flag quiz with a timer and a practice round for the ones you miss.`,
    shareLine: (count) => `Pick the flag: ${count} countries, and four flags to choose from.`,
    indexPath: "/pick-flag",
    playPath: "/pick-flag",
  },
  {
    id: "shapename",
    kind: "shapes",
    title: "Name the shape",
    summary: "You see a country’s outline. Type the country, or pick it from four.",
    invite: "Name their shapes",
    indexTitle: "Name the shape: which country has this outline?",
    indexDescription:
      "A free country shape quiz: the outline of one country at a time is shown and you type its name, with suggestions as you type. An easy mode gives four countries to choose from. Play a single region, a continent or the whole world.",
    mapTitle: (map, count) => `${map} shape quiz: name ${count} countries by their outline`,
    mapDescription: (map, count) =>
      `${map}: the outlines of its ${count} countries are shown one at a time, and you type the country. A free country shape quiz with hints, an easy mode and a practice round.`,
    shareLine: (count) => `Name the shape: ${count} outlines, and you type the country of each.`,
    indexPath: "/name-shape",
    playPath: "/name-shape",
  },
  {
    id: "shapepick",
    kind: "shapes",
    title: "Pick the shape",
    summary: "You get a name or a flag. Pick its outline out of four.",
    invite: "Pick out their shapes",
    indexTitle: "Pick the shape: which of four outlines is the country's?",
    indexDescription:
      "A free country shape quiz: you get the name of a country and pick its outline out of four. Play a single region, a continent or the whole world.",
    mapTitle: (map, count) => `${map} shape quiz: pick the outline of ${count} countries`,
    mapDescription: (map, count) =>
      `${map}: for each of its ${count} countries, pick the right outline out of four. A free country shape quiz with a timer and a practice round for the ones you miss.`,
    shareLine: (count) => `Pick the shape: ${count} countries, and four outlines to choose from.`,
    indexPath: "/pick-shape",
    playPath: "/pick-shape",
  },
];

export const GAME_BY_ID = Object.fromEntries(GAMES.map((g) => [g.id, g])) as Record<
  GameId,
  GameInfo
>;
