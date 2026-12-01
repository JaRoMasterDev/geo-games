// Matching what a player types against country names.

import { COUNTRIES, type Country } from "./countries";

/**
 * Other names people commonly use, by country id. Written as they would be
 * typed; they go through `normalizeName` like everything else.
 */
const ALIASES: Record<string, string[]> = {
  "840": ["USA", "US", "United States of America", "America"],
  "826": ["UK", "Great Britain", "Britain"],
  "203": ["Czech Republic"],
  "703": ["Slovak Republic"],
  "528": ["Holland"],
  "643": ["Russian Federation"],
  "792": ["Türkiye"],
  "807": ["Macedonia"],
  "336": ["Vatican", "Holy See"],
  "070": ["Bosnia", "Bosnia Herzegovina"],
  "384": ["Ivory Coast", "Cote d Ivoire"],
  "132": ["Cape Verde"],
  "748": ["Swaziland"],
  "180": [
    "Democratic Republic of the Congo",
    "Democratic Republic of Congo",
    "DRC",
    "Congo Kinshasa",
  ],
  "178": ["Congo", "Republic of Congo", "Congo Republic", "Congo Brazzaville"],
  "140": ["CAR"],
  "678": ["Sao Tome"],
  "104": ["Burma"],
  "626": ["East Timor", "Timor"],
  "704": ["Viet Nam"],
  "418": ["Lao"],
  "096": ["Brunei Darussalam"],
  "410": ["Republic of Korea", "Korea South"],
  "408": ["DPRK", "Korea North"],
  "784": ["UAE", "Emirates"],
  "275": ["State of Palestine"],
  "417": ["Kyrgyz Republic"],
  "780": ["Trinidad", "Trinidad Tobago"],
  "028": ["Antigua"],
  "659": ["Saint Kitts"],
  "670": ["Saint Vincent"],
  "583": ["Federated States of Micronesia"],
  "598": ["PNG"],
  "882": ["Western Samoa"],
  "090": ["Solomons"],
};

/**
 * Reduces a typed name to a comparable form: no accents, case or punctuation,
 * no leading "the", "&" read as "and", "St" read as "Saint".
 */
export function normalizeName(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[’'`.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the /, "")
    .replace(/\bst\b/g, "saint");
}

/** Every accepted spelling of a country, normalised. */
function spellingsOf(country: Country): string[] {
  return [country.name, ...(ALIASES[country.id] ?? [])].map(normalizeName);
}

export type NameMatcher = {
  /** The country a typed name refers to, if any. */
  find(input: string): Country | null;
  /**
   * Whether the typed text is also the start of a longer name of a different
   * country that is still open, as "Niger" is of "Nigeria". Such an answer
   * should wait for Enter instead of being taken mid-word.
   */
  couldGrow(input: string, isOpen: (country: Country) => boolean): boolean;
};

export function nameMatcher(countries: readonly Country[]): NameMatcher {
  const bySpelling = new Map<string, Country>();
  for (const country of countries) {
    for (const spelling of spellingsOf(country)) {
      if (!bySpelling.has(spelling)) bySpelling.set(spelling, country);
    }
  }

  return {
    find(input) {
      return bySpelling.get(normalizeName(input)) ?? null;
    },
    couldGrow(input, isOpen) {
      const typed = normalizeName(input);
      const exact = bySpelling.get(typed);
      for (const [spelling, country] of bySpelling) {
        if (spelling.length > typed.length && spelling.startsWith(typed) && country !== exact && isOpen(country)) {
          return true;
        }
      }
      return false;
    },
  };
}

/** Matcher over all countries, for telling "not on this map" from "not a country". */
export const ANY_COUNTRY = nameMatcher(COUNTRIES);
