"use client";

import { useState } from "react";
import type { Country } from "@/lib/countries";
import { PICTURES, type PictureKind } from "@/lib/pictures";

type Props = {
  kind: PictureKind;
  country: Country;
  /** Must not name the country while its picture is the question. */
  alt: string;
  /** Sizes the picture and gives it its border. The proportions are those of its kind. */
  className?: string;
  /** For pictures further down a long sheet. */
  lazy?: boolean;
  /**
   * Called when the picture cannot be shown. Its box then stays empty instead
   * of saying so: whoever asks has something else to show.
   */
  onFail?: () => void;
};

/**
 * One country's flag or outline, on paper. Give it a `key` of the country's
 * id where the country changes, so the last picture never lingers under a new
 * question.
 */
export default function Picture({
  kind,
  country,
  alt,
  className = "",
  lazy = false,
  onFail,
}: Props) {
  const { noun, url, width, height, inked } = PICTURES[kind];
  const [failures, setFailures] = useState(0);

  return (
    // The paper and the border belong to this box: an inked picture is
    // inverted in the dark scheme, and they must not be. A span, because the
    // picture also sits inside buttons.
    <span className={`block bg-paper ${className}`}>
      {failures > 1 ? (
        !onFail && (
          <span
            className="grid place-items-center p-2 text-center text-xs text-muted"
            style={{ aspectRatio: `${width} / ${height}` }}
          >
            This {noun} did not load. Reload the page to try again.
          </span>
        )
      ) : (
        // An SVG has nothing for next/image to optimise.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          // A second address makes the browser ask again after a failed load.
          src={failures === 0 ? url(country) : `${url(country)}&retry=${failures}`}
          alt={alt}
          width={width}
          height={height}
          draggable={false}
          loading={lazy ? "lazy" : "eager"}
          decoding="async"
          onError={() => {
            if (failures === 1) onFail?.();
            setFailures((n) => n + 1);
          }}
          className={`pointer-events-none block h-auto w-full select-none ${inked ? "pic-ink" : ""}`}
        />
      )}
    </span>
  );
}
