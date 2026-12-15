"use client";

// Pieces every map game needs: the map data, the size of the map box, and the
// marks used to show how a country was found.

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Area } from "@/lib/countries";
import {
  buildShapes,
  projectShapes,
  projectionFor,
  wrappingWorldProjection,
  type ProjectedShape,
  type Shape,
  type Wrap,
} from "@/lib/geo";
import type { Tier } from "./MapView";

let shapesPromise: Promise<Shape[]> | undefined;

/** Loads and prepares the country shapes once per page load. */
export function loadShapes(): Promise<Shape[]> {
  shapesPromise ??= import("world-atlas/countries-50m.json").then((m) => buildShapes(m.default));
  shapesPromise.catch(() => {
    shapesPromise = undefined;
  });
  return shapesPromise;
}

// The picture games shuffle too, without a map; the function lives with the rest of lib/.
export { shuffled } from "@/lib/random";

export type Size = { width: number; height: number };

/** Strip at the bottom of the map kept free for the buttons that sit on it. */
const CONTROL_STRIP = 56;

export type ProjectedMap = {
  projected: ProjectedShape[];
  byId: ReadonlyMap<string, ProjectedShape>;
  /** Set for the world map, which repeats sideways; `null` for a region, which has edges. */
  wrap: Wrap | null;
};

/** Projects the shapes for an area into a map box of the given size. */
export function projectArea(area: Area, shapes: Shape[], size: Size): ProjectedMap {
  const pad = Math.round(Math.min(size.width, size.height) * 0.04);
  const { projection, wrap } = area.bounds
    ? { projection: projectionFor(area, size.width, size.height, pad, CONTROL_STRIP), wrap: null }
    : wrappingWorldProjection(size.width, size.height, pad, CONTROL_STRIP);
  const projected = projectShapes(shapes, projection).filter((p) => p.d !== "");
  return { projected, byId: new Map(projected.map((p) => [p.shape.id, p])), wrap };
}

/** Tracks an element's size; later changes are debounced because re-projecting is costly. */
export function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<Size | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let measured = false;
    const observer = new ResizeObserver(([entry]) => {
      const next = {
        width: Math.round(entry.contentRect.width),
        height: Math.round(entry.contentRect.height),
      };
      // A hidden page reports 0×0; keep the last real size.
      if (next.width < 50 || next.height < 50) return;
      clearTimeout(timer);
      timer = setTimeout(
        () => {
          measured = true;
          setSize((prev) =>
            prev && prev.width === next.width && prev.height === next.height ? prev : next,
          );
        },
        measured ? 140 : 0,
      );
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, []);

  return [ref, size] as const;
}

/** The same marks the map uses, as a CSS background: solid, striped or dotted. */
export function swatch(color: string, tier: Tier): CSSProperties {
  if (tier === "first") return { background: color };
  if (tier === "later") {
    return {
      background: `repeating-linear-gradient(135deg, ${color} 0 2px, var(--land) 2px 4px)`,
    };
  }
  return {
    backgroundColor: "var(--land)",
    backgroundImage: `radial-gradient(${color} 1.1px, transparent 1.5px)`,
    backgroundSize: "4px 4px",
  };
}

/**
 * Type size for the big line above the map. On a phone the longest names only
 * fit on one line at a smaller size and a narrower width; from `sm` up there is room.
 */
export function headlineSize(text: string): string {
  if (text.length > 26) return "text-xl font-stretch-extra-condensed sm:text-4xl sm:font-stretch-condensed";
  if (text.length > 20) return "text-xl font-stretch-condensed sm:text-4xl";
  if (text.length > 11) return "text-2xl font-stretch-condensed sm:text-4xl";
  return "text-3xl font-stretch-condensed sm:text-4xl";
}

/**
 * Tells a `pic-box` the proportions of the pictures in it, width over height.
 * The `pic-one` and `pic-four` rules in globals.css size the pictures by it.
 */
export function picRatio({ width, height }: { width: number; height: number }): CSSProperties {
  return { "--pic-ratio": width / height } as CSSProperties;
}
