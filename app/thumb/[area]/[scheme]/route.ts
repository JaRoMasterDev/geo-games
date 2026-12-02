import { cacheLife } from "next/cache";
import { AREAS, AREA_BY_SLUG } from "@/lib/countries";
import { mapSvg, type MapScheme } from "@/lib/thumbnail";

// Small static map of an area with its countries highlighted, served as an
// SVG image so the map list stays light and the maps load lazily. Each map
// comes in a light and a dark version; the page picks one with <picture>.

const SCHEMES: readonly MapScheme[] = ["light", "dark"];

export function generateStaticParams() {
  return AREAS.flatMap((area) => SCHEMES.map((scheme) => ({ area: area.slug, scheme })));
}

async function thumbnailSvg(
  paramsPromise: Promise<{ area: string; scheme: string }>,
): Promise<string | null> {
  "use cache";
  // The map data only changes with a new build.
  cacheLife("max");
  const params = await paramsPromise;
  const area = AREA_BY_SLUG.get(params.area);
  const scheme = SCHEMES.find((s) => s === params.scheme);
  if (!area || !scheme) return null;
  return mapSvg(area, { width: 320, height: 200, pad: area.bounds ? 4 : 8, scheme });
}

export async function GET(_request: Request, { params }: RouteContext<"/thumb/[area]/[scheme]">) {
  const svg = await thumbnailSvg(params);
  if (!svg) return new Response("Not found", { status: 404 });
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
