// Geometry helpers shared by the server-rendered thumbnails and the game map.

import {
  geoAzimuthalEqualArea,
  geoCentroid,
  geoCircle,
  geoDistance,
  geoEqualEarth,
  geoEquirectangularRaw,
  geoPath,
  geoProjection,
  type GeoContext,
  type GeoProjection,
} from "d3-geo";
import type { Feature, MultiPolygon, Polygon } from "geojson";
import { feature, merge, neighbors } from "topojson-client";
import type {
  GeometryCollection,
  MultiPolygon as TopoMultiPolygon,
  Polygon as TopoPolygon,
  Topology,
} from "topojson-specification";
import {
  COUNTRY_BY_ID,
  KOSOVO_ID,
  TERRITORY_NAMES,
  type Area,
  type Country,
} from "./countries";
import { MAP_COLORS } from "./palette";

export type Shape = {
  /** Unique key. For countries this is the country id. */
  id: string;
  name: string;
  /** `null` for territories and other land that is not one of the 197 countries. */
  country: Country | null;
  /** Index into `MAP_COLORS`. No two countries that touch share one. */
  color: number;
  geometry: Polygon | MultiPolygon;
};

type CountryGeometry = (TopoPolygon | TopoMultiPolygon) & {
  id?: string | number;
  properties?: { name?: string };
};

// Pieces the source data keeps separate but that belong to one of our countries.
// The second group only exists in the 1:10m edition, which lib/outlineSvg.ts
// draws the outlines from; left apart they would cut holes and slivers into
// those outlines that the 1:50m map does not have.
const MERGE_INTO: Record<string, string> = {
  Somaliland: "706",
  "N. Cyprus": "196",
  Kosovo: KOSOVO_ID,

  "Cyprus U.N. Buffer Zone": "196",
  Dhekelia: "196",
  Akrotiri: "196",
  Baikonur: "398",
  "USNB Guantanamo Bay": "192",
};

/** Turns a Natural Earth topology into one shape per country / territory. */
export function buildShapes(topology: Topology): Shape[] {
  const collection = topology.objects.countries as GeometryCollection;
  const geometries = collection.geometries as CountryGeometry[];
  const groups = new Map<string, { rawName: string; parts: CountryGeometry[] }>();

  const keys = geometries.map((g) => {
    const rawName = g.properties?.name ?? "";
    if (rawName === "Antarctica") return null;
    return MERGE_INTO[rawName] ?? (g.id != null ? String(g.id) : `t:${rawName}`);
  });

  geometries.forEach((g, i) => {
    const key = keys[i];
    if (key === null) return;
    const group = groups.get(key);
    if (group) group.parts.push(g);
    else groups.set(key, { rawName: g.properties?.name ?? "", parts: [g] });
  });

  const shapes: Shape[] = [];
  for (const [id, { rawName, parts }] of groups) {
    const geometry =
      parts.length === 1
        ? ((feature(topology, parts[0]) as Feature).geometry as Polygon | MultiPolygon)
        : merge(topology, parts);
    const country = COUNTRY_BY_ID.get(id) ?? null;
    shapes.push({
      id,
      country,
      color: 0,
      name: country?.name ?? TERRITORY_NAMES[rawName] ?? rawName,
      geometry,
    });
  }

  // Tuvalu is too small to appear in the 1:50m data; give it a stand-in so it
  // still gets a marker on the map.
  const tuvalu = COUNTRY_BY_ID.get("798");
  if (tuvalu && !groups.has("798")) {
    shapes.push({
      id: tuvalu.id,
      country: tuvalu,
      color: 0,
      name: tuvalu.name,
      geometry: geoCircle().center([179.2, -8.52]).radius(0.05)(),
    });
  }

  // Which countries share a border, read off the arcs they have in common.
  const borders = new Map<string, Set<string>>();
  const link = (a: string, b: string) => {
    if (a === b || !COUNTRY_BY_ID.has(a) || !COUNTRY_BY_ID.has(b)) return;
    if (!borders.has(a)) borders.set(a, new Set());
    if (!borders.has(b)) borders.set(b, new Set());
    borders.get(a)!.add(b);
    borders.get(b)!.add(a);
  };
  neighbors(geometries).forEach((adjacent, i) => {
    const a = keys[i];
    if (a === null) return;
    for (const j of adjacent) {
      const b = keys[j];
      if (b !== null) link(a, b);
    }
  });

  assignColors(shapes.filter((s) => s.country), borders);
  return shapes;
}

/**
 * Colours the countries so that neighbours always differ. Island nations have
 * no borders, so they are set against the three countries nearest to them;
 * otherwise a chain of islands could all come out the same colour.
 */
function assignColors(countries: Shape[], borders: Map<string, Set<string>>) {
  const centroids = new Map(countries.map((s) => [s.id, geoCentroid(s.geometry)]));
  const islands = countries.filter((s) => !borders.get(s.id)?.size);
  for (const island of islands) {
    const from = centroids.get(island.id)!;
    const nearest = countries
      .filter((s) => s.id !== island.id)
      .map((s) => ({ id: s.id, d: geoDistance(from, centroids.get(s.id)!) }))
      .sort((a, b) => a.d - b.d || a.id.localeCompare(b.id))
      .slice(0, 3);
    for (const { id } of nearest) {
      if (!borders.has(island.id)) borders.set(island.id, new Set());
      if (!borders.has(id)) borders.set(id, new Set());
      borders.get(island.id)!.add(id);
      borders.get(id)!.add(island.id);
    }
  }

  // Smallest-last ordering: peel off the least connected country each time,
  // then colour in reverse. For a map this never needs more than six colours.
  const degree = new Map(countries.map((s) => [s.id, borders.get(s.id)?.size ?? 0]));
  const remaining = new Set(countries.map((s) => s.id));
  const order: string[] = [];
  while (remaining.size > 0) {
    let pick = "";
    for (const id of remaining) {
      if (!pick || degree.get(id)! < degree.get(pick)! || (degree.get(id) === degree.get(pick) && id < pick)) {
        pick = id;
      }
    }
    remaining.delete(pick);
    order.push(pick);
    for (const n of borders.get(pick) ?? []) {
      if (remaining.has(n)) degree.set(n, degree.get(n)! - 1);
    }
  }

  const colorOf = new Map<string, number>();
  const used = MAP_COLORS.map(() => 0);
  for (const id of order.reverse()) {
    const taken = new Set<number>();
    for (const n of borders.get(id) ?? []) {
      const c = colorOf.get(n);
      if (c !== undefined) taken.add(c);
    }
    // Among the free colours, take the one used least so far, to keep the map balanced.
    let best = -1;
    for (let c = 0; c < MAP_COLORS.length; c++) {
      if (taken.has(c)) continue;
      if (best === -1 || used[c] < used[best]) best = c;
    }
    if (best === -1) best = used.indexOf(Math.min(...used));
    colorOf.set(id, best);
    used[best]++;
  }

  for (const shape of countries) shape.color = colorOf.get(shape.id) ?? 0;
}

/**
 * Projection for an area, fitted to a width × height viewport. `pad` keeps the
 * area clear of the edges; `padBottom` reserves extra room below it for
 * controls that float over the map.
 */
export function projectionFor(
  area: Area,
  width: number,
  height: number,
  pad = 0,
  padBottom = 0,
): GeoProjection {
  const extent: [[number, number], [number, number]] = [
    [pad, pad],
    [width - pad, height - pad - padBottom],
  ];
  let projection: GeoProjection;

  if (!area.bounds) {
    // Whole world: Equal Earth, rotated so the cut runs through the Bering Strait.
    projection = geoEqualEarth().rotate([-WORLD_CENTRE, 0]);
    projection.fitExtent(extent, {
      type: "MultiPoint",
      coordinates: [
        [WORLD_CENTRE - 179.9, 0],
        [WORLD_CENTRE + 179.9, 0],
        [WORLD_CENTRE, WORLD_NORTH],
        [WORLD_CENTRE, WORLD_SOUTH],
      ],
    });
  } else {
    // Regions: equal-area azimuthal projection centred on the region, so
    // shapes and relative sizes stay honest at every latitude.
    const [w, s, e, n] = area.bounds;
    const points: [number, number][] = [];
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const lon = w + ((e - w) * i) / steps;
      const lat = s + ((n - s) * i) / steps;
      points.push([lon, s], [lon, n], [w, lat], [e, lat]);
    }
    projection = geoAzimuthalEqualArea()
      .rotate([-(w + e) / 2, -(s + n) / 2])
      .clipAngle(120);
    projection.fitExtent(extent, { type: "MultiPoint", coordinates: points });
  }

  return projection.clipExtent([
    [0, 0],
    [width, height],
  ]);
}

/** Where one copy of a map that repeats sideways starts, and how wide it is, in px. */
export type Wrap = { left: number; width: number };

/** The meridian in the middle of the world map; the cut on the far side runs through the Bering Strait. */
const WORLD_CENTRE = 11;
/** The latitudes the world map is fitted to: all the land there is, without Antarctica. */
const WORLD_NORTH = 84;
const WORLD_SOUTH = -57;

/**
 * World map for the game, which can be laid side by side with itself to pan
 * around the globe without end. Equal Earth can't do that: its left and right
 * edges bulge, so two copies only meet at the equator. Here every meridian is
 * a straight vertical line, and one copy ends exactly where the next begins.
 * The price is that land far from the equator is drawn wider than it is.
 *
 * Fitted like `projectionFor`, but only from top to bottom: sideways the map
 * goes on, so it may fill the whole width.
 */
export function wrappingWorldProjection(
  width: number,
  height: number,
  pad = 0,
  padBottom = 0,
): { projection: GeoProjection; wrap: Wrap } {
  const rad = Math.PI / 180;
  const top = geoEquirectangularRaw(0, WORLD_NORTH * rad)[1];
  const bottom = geoEquirectangularRaw(0, WORLD_SOUTH * rad)[1];
  const room = Math.max(height - 2 * pad - padBottom, 1);
  const scale = Math.min(width / (2 * Math.PI), room / (top - bottom));
  const period = 2 * Math.PI * scale;
  const left = (width - period) / 2;

  const projection = geoProjection(geoEquirectangularRaw)
    .rotate([-WORLD_CENTRE, 0])
    .scale(scale)
    .translate([width / 2, (height - padBottom) / 2 + (scale * (top + bottom)) / 2])
    .clipExtent([
      [left - 1, 0],
      [left + period + 1, height],
    ]);

  return { projection, wrap: { left, width: period } };
}

/** Minimal SVG path writer that rounds coordinates and drops near-duplicate points. */
class PathWriter implements GeoContext {
  private parts: string[] = [];
  private lastX = NaN;
  private lastY = NaN;
  private readonly factor: number;

  constructor(
    digits: number,
    private readonly minStep: number,
  ) {
    this.factor = 10 ** digits;
  }

  private fmt(v: number) {
    return Math.round(v * this.factor) / this.factor;
  }

  moveTo(x: number, y: number) {
    this.parts.push(`M${this.fmt(x)},${this.fmt(y)}`);
    this.lastX = x;
    this.lastY = y;
  }

  lineTo(x: number, y: number) {
    if (
      Math.abs(x - this.lastX) < this.minStep &&
      Math.abs(y - this.lastY) < this.minStep
    ) {
      return;
    }
    this.parts.push(`L${this.fmt(x)},${this.fmt(y)}`);
    this.lastX = x;
    this.lastY = y;
  }

  closePath() {
    this.parts.push("Z");
  }

  // Only used for point geometries, which we never draw.
  arc() {}
  beginPath() {}

  take(): string {
    const d = this.parts.join("");
    this.parts = [];
    this.lastX = this.lastY = NaN;
    return d;
  }
}

export type ProjectedShape = {
  shape: Shape;
  /** SVG path data, empty when nothing of the shape is inside the viewport. */
  d: string;
  /** Area of the largest visible piece in px² (how easy the shape is to hit). */
  area: number;
  /** Centre of the largest visible piece, or `null` when out of view. */
  anchor: [number, number] | null;
  /** Half the diagonal of the largest visible piece's bounding box, in px. */
  radius: number;
};

export function projectShapes(
  shapes: Shape[],
  projection: GeoProjection,
  { digits = 2, minStep = 0.05 } = {},
): ProjectedShape[] {
  const writer = new PathWriter(digits, minStep);
  const draw = geoPath(projection, writer);
  const measure = geoPath(projection);

  return shapes.map((shape) => {
    draw(shape.geometry);
    const d = writer.take();

    const polygons =
      shape.geometry.type === "Polygon"
        ? [shape.geometry.coordinates]
        : shape.geometry.coordinates;
    let largest = 0;
    let largestPolygon: Polygon | null = null;
    for (const coordinates of polygons) {
      const polygon: Polygon = { type: "Polygon", coordinates };
      const a = measure.area(polygon);
      if (a > largest) {
        largest = a;
        largestPolygon = polygon;
      }
    }

    let anchor: [number, number] | null = null;
    let radius = 0;
    if (largestPolygon) {
      const [cx, cy] = measure.centroid(largestPolygon);
      if (Number.isFinite(cx) && Number.isFinite(cy)) {
        anchor = [cx, cy];
        const [[x0, y0], [x1, y1]] = measure.bounds(largestPolygon);
        radius = Math.hypot(x1 - x0, y1 - y0) / 2;
      }
    }

    return { shape, d, area: largest, anchor, radius };
  });
}
