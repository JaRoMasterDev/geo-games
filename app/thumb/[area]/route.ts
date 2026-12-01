import { cacheLife } from "next/cache";
import topology from "world-atlas/countries-50m.json";
import { AREAS, AREA_BY_SLUG, countriesOf } from "@/lib/countries";
import { buildShapes, projectShapes, projectionFor, type Shape } from "@/lib/geo";
import { MAP_COLORS } from "@/lib/palette";

// Small static map of an area with its countries highlighted, served as an
// SVG image so the area list stays light and the maps load lazily.

const WIDTH = 320;
const HEIGHT = 200;

// Neutrals mirror app/globals.css (an SVG loaded as an image can't see the
// page's CSS variables, but it does follow the colour scheme). The area's
// countries are printed in their map colours; everything else stays pale.
const STYLE =
  `.o{fill:#e3e9ea}.l{fill:#cfd3ce;stroke:#e3e9ea;stroke-width:.4}` +
  `.t{stroke:#141412;stroke-width:.35;stroke-linejoin:round}` +
  MAP_COLORS.map((color, i) => `.c${i}{fill:${color}}`).join("") +
  `@media (prefers-color-scheme:dark){.o{fill:#131312}.l{fill:#2a2a27;stroke:#131312}}`;

let shapes: Shape[] | undefined;

export function generateStaticParams() {
  return AREAS.map((area) => ({ area: area.slug }));
}

async function thumbnailSvg(slugPromise: Promise<string>): Promise<string | null> {
  "use cache";
  // The map data only changes with a new build.
  cacheLife("max");
  const area = AREA_BY_SLUG.get(await slugPromise);
  if (!area) return null;
  shapes ??= buildShapes(topology);

  const targetIds = new Set(countriesOf(area).map((c) => c.id));
  const projected = projectShapes(
    shapes,
    projectionFor(area, WIDTH, HEIGHT, area.bounds ? 4 : 8),
    { digits: 1, minStep: 0.6 },
  );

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
      dots += `<circle class="t c${p.shape.color}" cx="${p.anchor[0].toFixed(1)}" cy="${p.anchor[1].toFixed(1)}" r="2.4"/>`;
    }
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}">` +
    `<style>${STYLE}</style>` +
    `<rect class="o" width="${WIDTH}" height="${HEIGHT}"/>` +
    `<path class="l" d="${land}"/>` +
    byColor.map((d, i) => `<path class="t c${i}" d="${d}"/>`).join("") +
    `${dots}</svg>`
  );
}

export async function GET(_request: Request, { params }: RouteContext<"/thumb/[area]">) {
  const svg = await thumbnailSvg(params.then((p) => p.area));
  if (!svg) return new Response("Not found", { status: 404 });
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
