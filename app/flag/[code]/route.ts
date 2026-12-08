import { readFile } from "node:fs/promises";
import path from "node:path";
import { cacheLife } from "next/cache";
import { COUNTRIES } from "@/lib/countries";

// The flag of one country as an SVG image, by lower-case ISO code. The
// pictures come from the flag-icons package, where every flag is drawn 4:3.
// They are prerendered, like the map thumbnails.

const CODES: ReadonlySet<string> = new Set(COUNTRIES.map((c) => c.iso2.toLowerCase()));

export function generateStaticParams() {
  return [...CODES].map((code) => ({ code }));
}

/** `code` must be one of CODES: it becomes part of a file name. */
async function flagSvg(code: string): Promise<string> {
  "use cache";
  // The flags only change with a new build.
  cacheLife("max");
  // next.config.ts lists these files for the deployed function.
  return readFile(
    path.join(process.cwd(), "node_modules/flag-icons/flags/4x3", `${code}.svg`),
    "utf8",
  );
}

export async function GET(_request: Request, { params }: RouteContext<"/flag/[code]">) {
  const { code } = await params;
  // Only the known codes reach the file system, or the cache.
  if (!CODES.has(code)) return new Response("Not found", { status: 404 });
  const svg = await flagSvg(code);
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
