"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Country } from "@/lib/countries";
import { ANY_COUNTRY } from "@/lib/names";

/** Suggestions offered at once. */
const LIMIT = 6;

type Props = {
  value: string;
  onChange: (value: string) => void;
  /** A country was chosen: from the suggestions, or by typing its name and pressing Enter. */
  onGuess: (country: Country) => void;
  /** Enter was pressed on text that does not settle on one country. */
  onUnclear: (message: string) => void;
  label: string;
  placeholder: string;
  /** Shown beside the text field. */
  aside?: ReactNode;
  /** Shown at the end of the row of suggestions. */
  trailing?: ReactNode;
};

/**
 * A text field for a country's name that suggests countries while you type.
 * The suggestions sit in a row under the field rather than in a list that
 * drops down, so they never cover what the question is about.
 */
export default function CountryInput({
  value,
  onChange,
  onGuess,
  onUnclear,
  label,
  placeholder,
  aside,
  trailing,
}: Props) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestions = useMemo(() => ANY_COUNTRY.suggest(value, LIMIT), [value]);
  // The suggestion chosen with the arrow keys. It only holds for the text it was chosen on.
  const [chosen, setChosen] = useState<{ value: string; index: number } | null>(null);

  const moved = chosen && chosen.value === value && chosen.index < suggestions.length;
  // A single suggestion is as good as chosen: Enter takes it, so it is marked.
  const active = moved ? chosen.index : suggestions.length === 1 ? 0 : -1;
  const optionId = (index: number) => `${listId}-${index}`;
  const activeId = active >= 0 ? optionId(active) : undefined;

  // Keep the chosen suggestion in view when the row scrolls.
  useEffect(() => {
    if (activeId) {
      document.getElementById(activeId)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [activeId]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const count = suggestions.length;
    if (event.key === "Escape") {
      setChosen(null);
    } else if (count > 0 && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      const from = moved ? chosen.index : step === 1 ? -1 : 0;
      setChosen({ value, index: (from + step + count) % count });
    }
  }

  function submit() {
    if (value.trim() === "") return;
    if (active >= 0) {
      onGuess(suggestions[active].country);
      return;
    }
    const exact = ANY_COUNTRY.find(value);
    if (exact && !ANY_COUNTRY.ambiguous(value)) {
      onGuess(exact);
      return;
    }
    if (suggestions.length > 0) {
      onUnclear("Several countries match. Pick one or keep typing.");
    } else {
      onUnclear("No country by that name. Check the spelling.");
      // Select the text so the next keystroke replaces it.
      inputRef.current?.select();
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="flex items-end justify-between gap-4">
        <input
          ref={inputRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          role="combobox"
          aria-label={label}
          aria-autocomplete="list"
          aria-expanded={suggestions.length > 0}
          aria-controls={listId}
          aria-activedescendant={activeId}
          placeholder={placeholder}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          className="h-9 min-w-0 flex-1 border-b-2 border-ink bg-transparent text-2xl font-extrabold leading-none font-stretch-condensed outline-none placeholder:font-normal placeholder:text-muted focus:shadow-[0_2px_0_0_var(--ink)] sm:h-11 sm:text-4xl"
        />
        {aside}
      </div>

      <div className="mt-2 flex h-9 items-stretch gap-2">
        <ul
          id={listId}
          role="listbox"
          aria-label="Suggestions"
          className="flex min-w-0 flex-1 items-stretch gap-2 overflow-x-auto [scrollbar-width:none]"
        >
          {suggestions.map(({ country, alias }, index) => (
            <li
              key={country.id}
              id={optionId(index)}
              role="option"
              aria-selected={index === active}
              // Keeps the text field focused, and the phone keyboard open.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onGuess(country)}
              className={`flex shrink-0 cursor-pointer items-center border border-ink px-3 text-sm font-semibold whitespace-nowrap ${
                index === active ? "bg-ink text-paper" : "bg-paper hover:bg-tint"
              }`}
            >
              {country.name}
              {alias && <span className="ml-1 font-normal opacity-70">({alias})</span>}
            </li>
          ))}
        </ul>
        {trailing}
      </div>
    </form>
  );
}
