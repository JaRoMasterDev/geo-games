// The atlas file is large; declaring its type here keeps TypeScript from
// inferring a literal type for hundreds of thousands of coordinates.
declare module "world-atlas/countries-50m.json" {
  import type { Topology } from "topojson-specification";
  const topology: Topology;
  export default topology;
}

// The detailed edition, for the outlines of the shape games. Server only.
declare module "world-atlas/countries-10m.json" {
  import type { Topology } from "topojson-specification";
  const topology: Topology;
  export default topology;
}
