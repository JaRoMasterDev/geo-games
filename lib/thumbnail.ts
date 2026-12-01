// A static picture of one map as an SVG string: the area's countries in their
// map colours, everything else pale. Used for the tiles on the front page and
// for the image shown when the site is shared.

import topology from "world-atlas/countries-50m.json";
import { countriesOf, type Area } from "./countries";
import { buildShapes, projectShapes, projectionFor, type Shape } from "./geo";
import { MAP_COLORS } from "./palette";

// Neutrals mirror app/globals.css. An SVG shown as an image can't see the
// page's CSS variables, so the colours are repeated here.
const LIGHT = { sea: "#e3e9ea", land: "#cfd3ce", ink: "#141412" };
const DARK = { sea: "#131312", land: "#2a2a27" };

let shapes: Shape[] | undefined;

type Options = {
  width: number;
  height: number;
  /** Space kept free around the area, in px. */
  pad: number;
  /**
   * "auto" follows the viewer's light or dark colour scheme through a style
   * sheet. "light" writes the light colours straight onto the shapes, for
   * renderers that don't read style sheets.
   */
  scheme: "auto" | "light";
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

  let land = "";
  let dots = "";
  const byColor = MAP_COLORS.map(() => "");
  const country = (color: number) =>
    scheme === "auto"
      ? `class="t c${color}"`
      : `fill="${MAP_COLORS[color]}" stroke="${LIGHT.ink}" stroke-width=".35" stroke-linejoin="round"`;

  for (const p of projected) {
    if (!p.anchor) continue;
    if (!targetIds.has(p.shape.id)) {
      land += p.d;
      continue;
    }
    byColor[p.shape.color] += p.d;
    // Island nations too small to read at this size get a dot instead.
    if (p.area < 5) {
      dots += `<circle ${country(p.shape.color)} cx="${p.anchor[0].toFixed(1)}" cy="${p.anchor[1].toFixed(1)}" r="2.4"/>`;
    }
  }

  const style =
    scheme === "auto"
      ? `<style>.o{fill:${LIGHT.sea}}.l{fill:${LIGHT.land};stroke:${LIGHT.sea};stroke-width:.4}` +
        `.t{stroke:${LIGHT.ink};stroke-width:.35;stroke-linejoin:round}` +
        MAP_COLORS.map((color, i) => `.c${i}{fill:${color}}`).join("") +
        `@media (prefers-color-scheme:dark){.o{fill:${DARK.sea}}.l{fill:${DARK.land};stroke:${DARK.sea}}}</style>`
      : "";
  const sea = scheme === "auto" ? `class="o"` : `fill="${LIGHT.sea}"`;
  const other =
    scheme === "auto" ? `class="l"` : `fill="${LIGHT.land}" stroke="${LIGHT.sea}" stroke-width=".4"`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
    style +
    `<rect ${sea} width="${width}" height="${height}"/>` +
    `<path ${other} d="${land}"/>` +
    byColor.map((d, i) => `<path ${country(i)} d="${d}"/>`).join("") +
    `${dots}</svg>`
  );
}
