import type { Metadata } from "next";
import { GAME_BY_ID } from "@/lib/games";
import { pageMetadata } from "@/lib/site";
import MapIndex from "../_components/MapIndex";

const game = GAME_BY_ID.shapename;

export const metadata: Metadata = pageMetadata({
  path: game.indexPath,
  title: game.indexTitle,
  description: game.indexDescription,
});

export default function NameShapeIndex() {
  return <MapIndex game="shapename" />;
}
