import { AREA_BY_SLUG } from "@/lib/countries";
import { SHARE_IMAGE_SIZE, SHARE_IMAGE_TYPE, shareImage } from "@/lib/shareImage";
import { SHARE_IMAGE, SITE_NAME } from "@/lib/site";

// The picture shown when a link to the site is shared: the name above a world
// map with every country in its colour. Each game on each map has its own,
// drawn by app/share/[game]/[area]/route.tsx.

export const alt = SHARE_IMAGE.alt;
export const size = SHARE_IMAGE_SIZE;
export const contentType = SHARE_IMAGE_TYPE;

export default function OpenGraphImage() {
  return shareImage(
    AREA_BY_SLUG.get("world")!,
    SITE_NAME,
    "Map, flag and shape games for learning the countries of the world.",
  );
}
