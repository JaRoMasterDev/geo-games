import { cacheLife } from "next/cache";
import { AREAS, AREA_BY_SLUG } from "@/lib/countries";
import { mapSvg } from "@/lib/thumbnail";

// Small static map of an area with its countries highlighted, served as an
// SVG image so the map list stays light and the maps load lazily.

export function generateStaticParams() {
  return AREAS.map((area) => ({ area: area.slug }));
}

async function thumbnailSvg(slugPromise: Promise<string>): Promise<string | null> {
  "use cache";
  // The map data only changes with a new build.
  cacheLife("max");
  const area = AREA_BY_SLUG.get(await slugPromise);
  if (!area) return null;
  return mapSvg(area, { width: 320, height: 200, pad: area.bounds ? 4 : 8, scheme: "auto" });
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
