// What the site is called and where it lives.

import type { Metadata } from "next";
import { AREAS, COUNTRIES, countriesOf, type Area } from "./countries";
import type { GameInfo } from "./games";
import { SHARE_IMAGE_SIZE, SHARE_IMAGE_TYPE } from "./shareImage";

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
  `Find a country on a blank map, name the one that is marked, name them all, or learn their flags and shapes: ` +
  `${COUNTRIES.length} countries on ${AREAS.length} maps, from single regions to the whole world.`;

/** Where the source code lives. The AGPL asks that people using the site can get it. */
export const SOURCE_URL = "https://github.com/JaRoMasterDev/geo-games";

/** Open Graph wants a language and a territory. The site is written in British English. */
export const SITE_LOCALE = "en_GB";

type ShareImage = { url: string; width: number; height: number; type: string; alt: string };

/** The picture shown when a link is shared, drawn by app/opengraph-image.tsx. */
export const SHARE_IMAGE: ShareImage = {
  url: "/opengraph-image",
  ...SHARE_IMAGE_SIZE,
  type: SHARE_IMAGE_TYPE,
  alt: `${SITE_NAME}: a world map with every country in its own colour`,
};

/** The picture for one game on one map, drawn by app/share/[game]/[area]/route.tsx. */
export function mapShareImage(game: GameInfo, area: Area): ShareImage {
  return {
    url: `/share/${game.id}/${area.slug}`,
    ...SHARE_IMAGE_SIZE,
    type: SHARE_IMAGE_TYPE,
    alt: `${area.name}: a map with each of its ${countriesOf(area).length} countries in its own colour`,
  };
}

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
  /** The picture for the social preview. Left out, it is the one of the whole site. */
  image?: ShareImage;
}): Metadata {
  const fullTitle = page.absoluteTitle ? page.title : `${page.title} · ${SITE_NAME}`;
  return {
    title: page.absoluteTitle ? { absolute: page.title } : page.title,
    description: page.description,
    alternates: { canonical: page.path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: SITE_LOCALE,
      url: page.path,
      title: fullTitle,
      description: page.description,
      images: [page.image ?? SHARE_IMAGE],
    },
  };
}
