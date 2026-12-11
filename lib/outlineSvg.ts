// The outline of one country as an SVG string, for the shape games.
//
// The outlines come from the 1:10m edition of the atlas. The 1:50m edition the
// maps are drawn from is too coarse to fill a picture with one small country:
// Singapore has nine points there. The 10m file is far too heavy for a
// browser, so the pictures are drawn here and served by app/outline/[code].

import "server-only";
import { geoArea, geoAzimuthalEqualArea, geoCentroid } from "d3-geo";
import type { MultiPolygon, Polygon, Position } from "geojson";
import type { Country } from "./countries";
import { buildShapes } from "./geo";

/** Side of the square the outline is drawn in. */
const BOX = 480;
/** Room kept free around the outline. */
const PAD = 34;
/** The page's ink in the light scheme. In the dark scheme the page inverts the picture. */
const INK = "#141412";

const EARTH_KM = 6371;

/*
 * Which parts of a country are in its picture. Fitting all of them would
 * shrink France to a speck beside French Guiana, so the picture holds the
 * largest piece and whatever is within reach of it, island by island.
 */

/** A piece joins when it is this close to one already in the picture, in km. */
const REACH_KM = 200;
/**
 * A piece of some size joins from further away, counted in radii of the
 * largest piece. Rocks under `ROCK_KM2` do not: far out at sea they would
 * shrink the country for something nobody can see.
 */
const REACH_RADII = 0.5;
const ROCK_KM2 = 1000;
/** A piece of at least this share of the largest one's area is a second mainland … */
const MAINLAND_SHARE = 0.15;
/** … and joins from this many radii away: Alaska, Peninsular Malaysia, the North Island. */
const MAINLAND_RADII = 4;

/**
 * Countries the rule gets wrong, by id, with the reach in km to use for every
 * one of their pieces instead.
 */
const REACH_OVERRIDES: Readonly<Record<string, number>> = {
  // The inner islands around Mahé; the outer ones are a thousand km of specks.
  "690": 50,
  // Tongatapu and ʻEua, not the whole chain of dots.
  "776": 30,
  // Pohnpei and the atolls beside it; the other states are hundreds of km off.
  "583": 60,
  // Taiwan and the Penghu islands, without Kinmen and Matsu off the mainland coast.
  "158": 100,
  // Manus is 240 km out.
  "598": 260,
};
// Kiribati has no entry on purpose. Its three island groups are thousands of
// km apart, and all of them together are a few dots in an empty picture. The
// rule leaves Kiritimati, the largest atoll and almost half the land.

/** Outer rings are walked in steps of about this many km when two pieces are measured. */
const SAMPLE_KM = 15;

type Vector = readonly [number, number, number];

type Piece = {
  /** One polygon: its outer ring, then its holes. */
  coordinates: Position[][];
  /** In km². */
  area: number;
  centre: Vector;
  /** Angle from the centre to the farthest sampled point, in radians. */
  radius: number;
  /** Points along the outer ring, as unit vectors. */
  points: Vector[];
};

function vector([lon, lat]: Position): Vector {
  const l = (lon * Math.PI) / 180;
  const p = (lat * Math.PI) / 180;
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
}

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** Angle between two unit vectors, in radians. */
function angle(a: Vector, b: Vector): number {
  return Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
}

/**
 * A few tiny rings in the atlas are wound the wrong way round, which d3 reads
 * as "everything but this island". Turns them back.
 */
function rewound(coordinates: Position[][]): Position[][] {
  return coordinates.map((ring, i) => {
    const small = geoArea({ type: "Polygon", coordinates: [ring] }) <= 2 * Math.PI;
    // An outer ring goes round the small side of the globe; a hole is wound the other way.
    return small === (i === 0) ? ring : [...ring].reverse();
  });
}

function pieceOf(coordinates: Position[][]): Piece {
  const polygon: Polygon = { type: "Polygon", coordinates };
  const points: Vector[] = [];
  let last: Vector | null = null;
  for (const position of coordinates[0]) {
    const v = vector(position);
    if (!last || angle(last, v) * EARTH_KM >= SAMPLE_KM) {
      points.push(v);
      last = v;
    }
  }
  const centre = vector(geoCentroid(polygon));
  let radius = 0;
  for (const p of points) radius = Math.max(radius, angle(centre, p));
  return { coordinates, area: geoArea(polygon) * EARTH_KM * EARTH_KM, centre, radius, points };
}

/** The pieces of a geometry, largest first. */
function piecesOf(geometry: Polygon | MultiPolygon): Piece[] {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons
    .map((coordinates) => pieceOf(rewound(coordinates)))
    .sort((a, b) => b.area - a.area);
}

/** Whether two pieces come within `reach` km of each other. */
function within(a: Piece, b: Piece, reach: number): boolean {
  const limit = reach / EARTH_KM;
  // The sampling can overstate a gap by one step; allow for it on both counts.
  const slack = SAMPLE_KM / EARTH_KM;
  if (angle(a.centre, b.centre) - a.radius - b.radius > limit + slack) return false;
  const least = Math.cos(limit + slack / 2);
  for (const p of a.points) {
    for (const q of b.points) {
      if (dot(p, q) >= least) return true;
    }
  }
  return false;
}

/** The pieces that go in the picture: the largest, and what is within reach of it. */
function pictured(id: string, pieces: Piece[]): Piece[] {
  const [main, ...rest] = pieces;
  const radius = Math.sqrt(main.area / Math.PI);
  const override = REACH_OVERRIDES[id];

  function reachOf(piece: Piece): number {
    if (override !== undefined) return override;
    if (piece.area >= MAINLAND_SHARE * main.area) return Math.max(REACH_KM, MAINLAND_RADII * radius);
    return piece.area < ROCK_KM2 ? REACH_KM : Math.max(REACH_KM, REACH_RADII * radius);
  }

  const kept = [main];
  let open = rest;
  // Each piece that joins is measured against the rest in turn, so a chain of islands holds together.
  for (let from = 0; from < kept.length && open.length > 0; from++) {
    const still: Piece[] = [];
    for (const piece of open) {
      if (within(piece, kept[from], reachOf(piece))) kept.push(piece);
      else still.push(piece);
    }
    open = still;
  }
  return kept;
}

/* Drawing. Sizes are in px of the 480 px box unless they say otherwise. */

type Point = readonly [number, number];

/** Rings smaller than this, in px², are left out. */
const TOO_SMALL = 1.5;
/**
 * In a state of small islands, one whose largest is under `ISLAND_KM2`, an
 * island under `SPECK` px² is drawn as a dot instead, as on the map
 * thumbnails: there the specks are the country.
 */
const ISLAND_KM2 = 10_000;
const SPECK = 40;
/** Largest picture allowed, in characters of path data; the outline is thinned until it fits. */
const MAX_LENGTH = 60_000;
/** How far a thinned outline may stray from the true one; each tolerance is tried in turn. */
const TOLERANCES = [0.25, 0.35, 0.5, 0.75, 1.1];
/**
 * Widths of the outline's stroke and of a dot, in px on screen whatever size
 * the picture is shown at. The stroke keeps slivers and small islands from
 * fading out in a small picture, and closes the seam where the atlas cuts
 * Russia and Fiji in two at 180°.
 */
const STROKE = 1.25;
const DOT = 4.5;

function ringArea(ring: readonly Point[]): number {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return Math.abs(sum) / 2;
}

/** Douglas–Peucker: drops the points of a closed ring that lie within `tolerance` of the line through their neighbours. */
function thinned(ring: readonly Point[], tolerance: number): Point[] {
  const keep = new Uint8Array(ring.length);
  keep[0] = keep[ring.length - 1] = 1;
  const spans: [number, number][] = [[0, ring.length - 1]];
  while (spans.length > 0) {
    const [first, last] = spans.pop()!;
    const [ax, ay] = ring[first];
    const dx = ring[last][0] - ax;
    const dy = ring[last][1] - ay;
    const length = Math.hypot(dx, dy);
    let farthest = -1;
    let most = tolerance;
    for (let i = first + 1; i < last; i++) {
      const px = ring[i][0] - ax;
      const py = ring[i][1] - ay;
      // The ring starts and ends on the same point, so its first span has no length.
      const distance = length === 0 ? Math.hypot(px, py) : Math.abs(px * dy - py * dx) / length;
      if (distance > most) {
        most = distance;
        farthest = i;
      }
    }
    if (farthest !== -1) {
      keep[farthest] = 1;
      spans.push([first, farthest], [farthest, last]);
    }
  }
  return ring.filter((_, i) => keep[i]);
}

const round = (value: number) => Math.round(value * 10) / 10;

/** Path data for one closed ring, or nothing when it has thinned down to a line. */
function ringPath(ring: readonly Point[], tolerance: number): string {
  let d = "";
  let count = 0;
  let lastX = NaN;
  let lastY = NaN;
  // The last point repeats the first; "Z" stands for it.
  for (const [px, py] of thinned(ring, tolerance).slice(0, -1)) {
    const x = round(px);
    const y = round(py);
    if (x === lastX && y === lastY) continue;
    d += `${count === 0 ? "M" : "L"}${x},${y}`;
    lastX = x;
    lastY = y;
    count++;
  }
  return count < 3 ? "" : `${d}Z`;
}

type Atlas = ReadonlyMap<string, Polygon | MultiPolygon>;

let detailed: Promise<Atlas> | undefined;
let coarse: Promise<Atlas> | undefined;

function geometries(topology: Parameters<typeof buildShapes>[0]): Atlas {
  return new Map(buildShapes(topology).map((shape) => [shape.id, shape.geometry]));
}

/** A largest piece under this many km² is not a shape but a leftover of the atlas's rounding. */
const DEGENERATE_KM2 = 0.05;

async function piecesFor(country: Country): Promise<Piece[]> {
  // Loaded when the first outline is asked for: parsing the atlas takes a moment.
  detailed ??= import("world-atlas/countries-10m.json").then((m) => geometries(m.default));
  const geometry = (await detailed).get(country.id);
  const pieces = geometry ? piecesOf(geometry) : [];
  // Vatican City is two points in the detailed atlas. The coarse one has a shape for it.
  if (pieces.length === 0 || pieces[0].area < DEGENERATE_KM2 || pieces[0].coordinates[0].length < 5) {
    coarse ??= import("world-atlas/countries-50m.json").then((m) => geometries(m.default));
    const fallback = (await coarse).get(country.id);
    if (fallback) return piecesOf(fallback);
  }
  return pieces;
}

/** The pieces as rings of px, fitted into the box, each with the size of its outer ring in px². */
function fitted(pieces: readonly Piece[]): { rings: Point[][]; size: number }[] {
  const outline: MultiPolygon = {
    type: "MultiPolygon",
    coordinates: pieces.map((piece) => piece.coordinates),
  };
  // Equal-area and centred on the country, so the shape is true at every
  // latitude and nothing is cut at the antimeridian.
  const [lon, lat] = geoCentroid(outline);
  const projection = geoAzimuthalEqualArea()
    .rotate([-lon, -lat])
    .fitExtent(
      [
        [PAD, PAD],
        [BOX - PAD, BOX - PAD],
      ],
      outline,
    );
  return pieces.map((piece) => {
    const rings = piece.coordinates.map((ring) =>
      ring.flatMap((position): Point[] => {
        const point = projection([position[0], position[1]]);
        return point ? [point] : [];
      }),
    );
    return { rings, size: ringArea(rings[0]) };
  });
}

export async function outlineSvg(country: Country): Promise<string> {
  const pieces = await piecesFor(country);
  if (pieces.length === 0) throw new Error(`The atlas has no outline for ${country.name}.`);
  let kept = pictured(country.id, pieces);
  const dotted = kept[0].area < ISLAND_KM2;

  let polygons = fitted(kept);
  if (!dotted) {
    // Rocks too small to draw must not set the frame either: fit again without them.
    const visible = kept.filter((_, i) => polygons[i].size >= TOO_SMALL);
    if (visible.length < kept.length) {
      kept = visible;
      polygons = fitted(kept);
    }
  }

  let dots = "";
  const drawn: Point[][][] = [];
  for (const { rings, size } of polygons) {
    if (dotted && size < SPECK) {
      const outer = rings[0];
      const x = outer.reduce((sum, p) => sum + p[0], 0) / outer.length;
      const y = outer.reduce((sum, p) => sum + p[1], 0) / outer.length;
      // A stroke with round ends and next to no length: a dot that keeps its
      // size on screen. Not of no length at all, which Safari does not draw.
      dots += `M${round(x)},${round(y)}h.01`;
    } else {
      drawn.push(rings);
    }
  }

  let d = "";
  for (const tolerance of TOLERANCES) {
    d = "";
    for (const [outer, ...holes] of drawn) {
      const path = ringPath(outer, tolerance);
      if (path === "") continue;
      d += path;
      for (const hole of holes) {
        if (ringArea(hole) >= TOO_SMALL) d += ringPath(hole, tolerance);
      }
    }
    if (d.length <= MAX_LENGTH) break;
  }
  // Better no build than an empty picture kept for good.
  if (d === "" && dots === "") throw new Error(`The outline of ${country.name} came out empty.`);

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${BOX}" height="${BOX}" viewBox="0 0 ${BOX} ${BOX}">` +
    `<g fill="${INK}" stroke="${INK}" stroke-linejoin="round" stroke-linecap="round">` +
    `<path fill-rule="evenodd" stroke-width="${STROKE}" vector-effect="non-scaling-stroke" d="${d}"/>` +
    (dots && `<path fill="none" stroke-width="${DOT}" vector-effect="non-scaling-stroke" d="${dots}"/>`) +
    `</g></svg>`
  );
}
