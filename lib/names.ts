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

/** One accepted spelling of a country. */
type Spelling = {
  country: Country;
  /** The spelling in comparable form. */
  text: string;
  /** The alias as it is written, or `null` for the country's own name. */
  alias: string | null;
};

/** Every accepted spelling of a country, its own name first. */
function spellingsOf(country: Country): Spelling[] {
  return [
    { country, text: normalizeName(country.name), alias: null },
    ...(ALIASES[country.id] ?? []).map((alias) => ({ country, text: normalizeName(alias), alias })),
  ];
}

/** Words inside a name that nobody looks a country up by. */
const SMALL_WORDS: ReadonlySet<string> = new Set(["and", "of", "the"]);

/** Whether a word of `text` after the first starts with `typed`, small words aside. */
function startsLaterWord(text: string, typed: string): boolean {
  for (let at = text.indexOf(` ${typed}`); at !== -1; at = text.indexOf(` ${typed}`, at + 1)) {
    const end = text.indexOf(" ", at + 1);
    if (!SMALL_WORDS.has(text.slice(at + 1, end === -1 ? undefined : end))) return true;
  }
  return false;
}

/** A country offered while typing, with the alias that matched if its own name did not. */
export type Suggestion = { country: Country; alias: string | null };

export type NameMatcher = {
  /** The country a typed name refers to, if any. */
  find(input: string): Country | null;
  /**
   * Whether the typed text is also the start of a longer name of a different
   * country that is still open, as "Niger" is of "Nigeria". Such an answer
   * should wait for Enter instead of being taken mid-word.
   */
  couldGrow(input: string, isOpen: (country: Country) => boolean): boolean;
  /**
   * Whether the typed text is a loose name for one country and also a whole
   * word in the name of another, as "Congo" is. Such an answer should not be
   * taken as either.
   */
  ambiguous(input: string): boolean;
  /**
   * Countries the typed text could be turning into, best first: names that
   * start with it, then names with a later word that does, then other names
   * a country goes by. Nothing for fewer than two letters.
   */
  suggest(input: string, limit: number): Suggestion[];
};

export function nameMatcher(countries: readonly Country[]): NameMatcher {
  const spellings = countries.flatMap(spellingsOf);
  const bySpelling = new Map<string, Country>();
  for (const { text, country } of spellings) {
    if (!bySpelling.has(text)) bySpelling.set(text, country);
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
    ambiguous(input) {
      const typed = normalizeName(input);
      // A name of several words says which country it means.
      if (typed.includes(" ")) return false;
      const exact = bySpelling.get(typed);
      if (!exact || normalizeName(exact.name) === typed) return false;
      return spellings.some((s) => s.country !== exact && ` ${s.text} `.includes(` ${typed} `));
    },
    suggest(input, limit) {
      const typed = normalizeName(input);
      if (typed.length < 2 || typed === "the") return [];
      // "St" is read as "Saint", but at the end it may be a word half typed: "United St".
      const forms = typed.endsWith("saint") ? [typed, `${typed.slice(0, -5)}st`] : [typed];

      // Lower is better: the country's own name from its start, then from a
      // later word, then other names it goes by, the shortest of them first.
      const found = new Map<Country, { score: number; alias: string | null }>();
      for (const { country, text, alias } of spellings) {
        const starts = forms.some((form) => text.startsWith(form));
        if (!starts && !forms.some((form) => startsLaterWord(text, form))) continue;
        const score = alias === null ? (starts ? 0 : 1) : (starts ? 2 : 3) + text.length / 1000;
        const known = found.get(country);
        if (!known || score < known.score) found.set(country, { score, alias });
      }
      return [...found]
        .sort(
          ([a, x], [b, y]) =>
            Math.floor(x.score) - Math.floor(y.score) || a.name.localeCompare(b.name),
        )
        .slice(0, limit)
        .map(([country, { alias }]) => ({ country, alias }));
    },
  };
}

/** Matcher over all countries, for telling "not on this map" from "not a country". */
export const ANY_COUNTRY = nameMatcher(COUNTRIES);
