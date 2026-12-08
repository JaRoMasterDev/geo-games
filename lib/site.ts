// What the site is called and where it lives.

import type { Metadata } from "next";
import { AREAS, COUNTRIES } from "./countries";

export const SITE_NAME = "Country Finder";

/**
 * Public address of the site, without a trailing slash. Used for canonical
 * links, the sitemap and social previews. Set NEXT_PUBLIC_SITE_URL to host a
 * copy somewhere else.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://geo-games.jarne-rolf.de"
).replace(/\/+$/, "");

export const SITE_TITLE = "Country Finder: learn the countries of the world on a map";

export const SITE_DESCRIPTION =
  `Free map quiz games for learning where the countries of the world are. ` +
  `Find a country on a blank map, name the one that is marked, name them all, or learn their flags: ` +
  `${COUNTRIES.length} countries on ${AREAS.length} maps, from single regions to the whole world.`;

/** Where the source code lives. The AGPL asks that people using the site can get it. */
export const SOURCE_URL = "https://github.com/JaRoMasterDev/geo-games";

/** The picture shown when a link is shared, drawn by app/opengraph-image.tsx. */
export const SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${SITE_NAME}: a world map with every country in its own colour`,
};

/**
 * Metadata for one page: title, description, its canonical address and a
 * matching social preview. Next.js replaces `openGraph` wholesale rather than
 * merging it with the layout's, so every page states its own.
 */
export function pageMetadata(page: {
  /** Path on the site, starting with "/". */
  path: string;
  /** Page title; the site name is appended unless `absoluteTitle` is set. */
  title: string;
  description: string;
  absoluteTitle?: boolean;
}): Metadata {
  const fullTitle = page.absoluteTitle ? page.title : `${page.title} · ${SITE_NAME}`;
  return {
    title: page.absoluteTitle ? { absolute: page.title } : page.title,
    description: page.description,
    alternates: { canonical: page.path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en",
      url: page.path,
      title: fullTitle,
      description: page.description,
      images: [SHARE_IMAGE],
    },
  };
}
