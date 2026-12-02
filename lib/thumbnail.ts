// A static picture of one map as an SVG string: the area's countries in their
// map colours, everything else pale. Used for the tiles on the front page and
// for the image shown when the site is shared.

import topology from "world-atlas/countries-50m.json";
import { countriesOf, type Area } from "./countries";
import { buildShapes, projectShapes, projectionFor, type Shape } from "./geo";
import { MAP_COLORS } from "./palette";

// Neutrals mirror app/globals.css. An SVG shown as an image can't see the
// page's CSS variables, so the colours are repeated here.
const NEUTRALS = {
  light: { sea: "#e3e9ea", land: "#cfd3ce" },
  dark: { sea: "#131312", land: "#2a2a27" },
};
/** Coloured countries are outlined in dark ink in both schemes. */
const OUTLINE = "#141412";

export type MapScheme = keyof typeof NEUTRALS;

let shapes: Shape[] | undefined;

type Options = {
  width: number;
  height: number;
  /** Space kept free around the area, in px. */
  pad: number;
  /**
   * Which neutrals to draw the sea and the other countries in. One picture
   * can't follow the viewer's colour scheme by itself: Safari ignores
   * `prefers-color-scheme` inside an SVG shown as an image, so the page picks
   * between a light and a dark picture instead.
   */
  scheme: MapScheme;
  /** Points closer together than this (px) are merged; raise it to shrink the file. */
  detail?: number;
};

export function mapSvg(area: Area, { width, height, pad, scheme, detail = 0.6 }: Options): string {
  shapes ??= buildShapes(topology);
  const targetIds = new Set(countriesOf(area).map((c) => c.id));
  const projected = projectShapes(shapes, projectionFor(area, width, height, pad), {
    digits: 1,
    minStep: detail,
  });
  const neutral = NEUTRALS[scheme];

  let land = "";
  let dots = "";
  const byColor = MAP_COLORS.map(() => "");

  for (const p of projected) {
    if (!p.anchor) continue;
    if (!targetIds.has(p.shape.id)) {
      land += p.d;
      continue;
    }
    byColor[p.shape.color] += p.d;
    // Island nations too small to read at this size get a dot instead.
    if (p.area < 5) {
      dots += `<circle fill="${MAP_COLORS[p.shape.color]}" cx="${p.anchor[0].toFixed(1)}" cy="${p.anchor[1].toFixed(1)}" r="2.4"/>`;
    }
  }

  // Colours are attributes, not a style sheet, so every renderer draws them.
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    `<rect fill="${neutral.sea}" width="${width}" height="${height}"/>` +
    `<path fill="${neutral.land}" stroke="${neutral.sea}" stroke-width=".4" d="${land}"/>` +
    `<g stroke="${OUTLINE}" stroke-width=".35" stroke-linejoin="round">` +
    byColor.map((d, i) => `<path fill="${MAP_COLORS[i]}" d="${d}"/>`).join("") +
    `${dots}</g></svg>`
  );
}
