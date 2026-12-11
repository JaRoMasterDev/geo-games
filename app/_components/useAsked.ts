"use client";

import { useEffect, useState } from "react";
import { COUNTRY_BY_ID, type Country } from "@/lib/countries";
import { hasDisplay } from "@/lib/display";
import { lookalikeOf } from "@/lib/flags";
import type { GameId } from "@/lib/games";
import { preloadPictures } from "@/lib/pictures";
import { useDisplay } from "./useDisplay";

/**
 * How the question at `index` of a round shows its country. `order` is the
 * round's country ids, absent while it is being dealt; `countries` are all
 * the countries of the map.
 */
export function useAsked(
  game: GameId,
  countries: readonly Country[],
  order: readonly string[] | undefined,
  index: number,
) {
  const chosen = useDisplay();
  const display = hasDisplay(game) ? chosen : "names";
  const flagged = display !== "names";
  const [failedId, setFailedId] = useState<string | null>(null);

  const id = order?.[index];
  const nextId = order?.[index + 1];

  // Fetch the next question's flag while this one is being answered.
  useEffect(() => {
    const next = flagged && nextId ? COUNTRY_BY_ID.get(nextId) : undefined;
    if (next) void preloadPictures("flags", [next]);
  }, [flagged, nextId]);

  // A flag alone must be enough to tell the country by. It is not when the
  // picture did not load, or when another country of the map has a flag that
  // looks the same: then the name is shown after all.
  const twin = id ? lookalikeOf(id) : null;
  const unclear = id === failedId || (twin !== null && countries.some((c) => c.id === twin));

  return {
    /** Whether the question has a place for a flag: not once the round is over. */
    flag: flagged && (!order || index < order.length),
    /** Whether the question names its country. */
    named: display !== "flags" || unclear,
    /** To be called with the id of a country whose flag did not load. */
    onFlagFail: setFailedId,
  };
}
