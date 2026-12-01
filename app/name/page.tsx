import type { Metadata } from "next";
import MapIndex from "../_components/MapIndex";

export const metadata: Metadata = {
  title: "Name them all",
  description:
    "Type the names of every country you can think of and watch them appear on the map.",
};

export default function NameIndex() {
  return <MapIndex game="name" />;
}
