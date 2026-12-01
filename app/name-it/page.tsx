import type { Metadata } from "next";
import MapIndex from "../_components/MapIndex";

export const metadata: Metadata = {
  title: "Name it",
  description: "One country is marked on the map at a time. Type its name.",
};

export default function NameItIndex() {
  return <MapIndex game="nameit" />;
}
