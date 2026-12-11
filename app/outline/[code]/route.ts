import { cacheLife } from "next/cache";
import { COUNTRIES, type Country } from "@/lib/countries";
import { outlineSvg } from "@/lib/outlineSvg";

// The outline of one country as an SVG image, by lower-case ISO code: the
// pictures of the shape games. They are prerendered, like the flags and the
// map thumbnails.

const BY_CODE: ReadonlyMap<string, Country> = new Map(
  COUNTRIES.map((c) => [c.iso2.toLowerCase(), c]),
);

export function generateStaticParams() {
  return [...BY_CODE.keys()].map((code) => ({ code }));
}

/** `code` must be one of BY_CODE. */
async function outline(code: string): Promise<string> {
  "use cache";
  // The atlas only changes with a new build.
  cacheLife("max");
  return outlineSvg(BY_CODE.get(code)!);
}

export async function GET(_request: Request, { params }: RouteContext<"/outline/[code]">) {
  const { code } = await params;
  // Only the known codes reach the atlas, or the cache.
  if (!BY_CODE.has(code)) return new Response("Not found", { status: 404 });
  const svg = await outline(code);
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
