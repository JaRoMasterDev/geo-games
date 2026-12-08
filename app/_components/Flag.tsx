"use client";

import { useState } from "react";
import type { Country } from "@/lib/countries";
import { flagUrl } from "@/lib/flags";

type Props = {
  country: Country;
  /** Must not name the country while its flag is the question. */
  alt: string;
  /** Sizes the picture; every flag is drawn 4:3. */
  className?: string;
  /** For flags further down a long sheet. */
  lazy?: boolean;
};

/**
 * One country's flag. Give it a `key` of the country's id where the country
 * changes, so the last flag never lingers under a new question.
 */
export default function Flag({ country, alt, className = "", lazy = false }: Props) {
  const [failures, setFailures] = useState(0);

  if (failures > 1) {
    return (
      <span
        className={`grid aspect-[4/3] place-items-center bg-paper p-2 text-center text-xs text-muted ${className}`}
      >
        This flag did not load. Reload the page to try again.
      </span>
    );
  }

  return (
    // An SVG has nothing for next/image to optimise.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // A second address makes the browser ask again after a failed load.
      src={failures === 0 ? flagUrl(country) : `${flagUrl(country)}&retry=${failures}`}
      alt={alt}
      width={640}
      height={480}
      draggable={false}
      loading={lazy ? "lazy" : "eager"}
      decoding="async"
      onError={() => setFailures((n) => n + 1)}
      className={`pointer-events-none aspect-[4/3] bg-paper select-none ${className}`}
    />
  );
}
