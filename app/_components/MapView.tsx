"use client";

import { select } from "d3-selection";
import "d3-transition";
import { zoom, zoomIdentity, zoomTransform, type ZoomBehavior } from "d3-zoom";
import {
  Fragment,
  memo,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { ProjectedShape, Shape, Wrap } from "@/lib/geo";
import { MAP_COLORS } from "@/lib/palette";

export type Tier = "first" | "later" | "missed";
export type MapLabel = { id: string; text: string; tone?: "good" | "bad" };
export type Spot = { x: number; y: number; r: number };

/** Countries drawn smaller than this (px² on screen) get a round marker as a bigger click target. */
const MARKER_BELOW_AREA = 60;
/** Countries drawn smaller than this (px²) get a ring when they are pointed out. */
const RING_BELOW_AREA = 2600;
/** Countries drawn smaller than this (px²) are labelled above the shape, not on it. */
const LABEL_ABOVE_BELOW_AREA = 400;
const MAX_ZOOM = 16;
/** A copy of a repeating map is drawn from this far (px) outside the view, for the marks that reach past its edge. */
const COPY_MARGIN = 48;

type Props = {
  width: number;
  height: number;
  projected: ProjectedShape[];
  byId: ReadonlyMap<string, ProjectedShape>;
  /** Set when the map repeats sideways: it can then be dragged left and right without end. */
  wrap?: Wrap | null;
  targetIds: ReadonlySet<string>;
  tiers: Readonly<Record<string, Tier>>;
  /** Country that is being given away (flashes until clicked). */
  revealId: string | null;
  /** Country highlighted in explore mode. */
  selectedId: string | null;
  /** Wrong guess to flash; `key` restarts the animation on repeat clicks. */
  flash: { id: string; key: number } | null;
  /** Hint spotlight: everything outside the circle is dimmed. */
  spot: Spot | null;
  labels: MapLabel[];
  /** Change to animate the view back to its starting position. */
  resetKey: number;
  onPick: (shape: Shape) => void;
  onHover?: (shape: Shape | null) => void;
  /** Set when countries are not answered by clicking: no hover tint, no hand cursor. */
  passive?: boolean;
};

type ShapeLayerProps = Pick<
  Props,
  "projected" | "targetIds" | "tiers" | "revealId" | "selectedId" | "flash"
> & {
  /** Prefix of this map's pattern ids. */
  uid: string;
};

type ShapeState = Omit<ShapeLayerProps, "projected" | "targetIds">;

function stateClass(id: string, { tiers, revealId, selectedId, flash }: ShapeState) {
  const tier = tiers[id];
  // Only a solid fill hides the paper; striped and dotted countries still show it.
  let cls = tier === "first" ? " is-solid" : tier ? "" : " is-blank";
  if (id === revealId) cls += " is-reveal";
  if (id === selectedId) cls += " is-selected";
  if (flash?.id === id) cls += " is-flash";
  return cls;
}

/**
 * A found country is printed in its own colour: solid when it was found on
 * the first try, striped when it took help, dotted when it had to be shown.
 */
function stateStyle(shape: Shape, { tiers, selectedId, uid }: ShapeState): CSSProperties | undefined {
  const tier = tiers[shape.id];
  if (!tier || shape.id === selectedId) return undefined;
  if (tier === "first") return { fill: MAP_COLORS[shape.color] };
  return { fill: `url(#${uid}-${tier === "later" ? "stripe" : "dot"}-${shape.color})` };
}

const ContextLayer = memo(function ContextLayer({
  projected,
  targetIds,
}: Pick<Props, "projected" | "targetIds">) {
  return (
    <g>
      {projected.map((p) =>
        targetIds.has(p.shape.id) ? null : (
          <path key={p.shape.id} className="shape" d={p.d} data-id={p.shape.id} />
        ),
      )}
    </g>
  );
});

const TargetLayer = memo(function TargetLayer({ projected, targetIds, ...state }: ShapeLayerProps) {
  return (
    <g>
      {projected.map((p) => {
        const id = p.shape.id;
        if (!targetIds.has(id)) return null;
        return (
          <path
            key={state.flash?.id === id ? `${id}:${state.flash.key}` : id}
            className={`shape is-target${stateClass(id, state)}`}
            style={stateStyle(p.shape, state)}
            d={p.d}
            data-id={id}
          />
        );
      })}
    </g>
  );
});

/** Remainder that is never negative. */
function mod(n: number, by: number) {
  return ((n % by) + by) % by;
}

/**
 * Animates the view back to its starting position. A map that repeats is
 * first moved, unseen, to the copy nearest to the start, so the way back is
 * never longer than half a turn around the world.
 */
function animateHome(
  svg: SVGSVGElement,
  behavior: ZoomBehavior<SVGSVGElement, unknown>,
  width: number,
  period: number | null,
) {
  const selection = select(svg);
  if (period) {
    const t = zoomTransform(svg);
    const turns = Math.round(((width / 2 - t.x) / t.k - width / 2) / period);
    if (turns !== 0) {
      selection.call(behavior.transform, zoomIdentity.translate(t.x + turns * period * t.k, t.y).scale(t.k));
    }
  }
  selection.transition().duration(350).call(behavior.transform, zoomIdentity);
}

export default function MapView({
  width,
  height,
  projected,
  byId,
  wrap = null,
  targetIds,
  tiers,
  revealId,
  selectedId,
  flash,
  spot,
  labels,
  resetKey,
  onPick,
  onHover,
  passive = false,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const hoverRef = useRef<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const { k } = view;
  // Pattern ids must be unique: a hidden, previously visited map can still be in the document.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const period = wrap?.width ?? null;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, MAX_ZOOM])
      .extent([
        [0, 0],
        [width, height],
      ])
      // A map that repeats has no left or right end to stop at.
      .translateExtent([
        [period ? -Infinity : 0, 0],
        [period ? Infinity : width, height],
      ])
      .clickDistance(5)
      .on("zoom", (event) => {
        const { x, y, k } = event.transform;
        setView({ x, y, k });
      });
    const selection = select(svg);
    selection.call(behavior).on("dblclick.zoom", null);
    selection.call(behavior.transform, zoomIdentity);
    zoomRef.current = behavior;
    return () => {
      selection.interrupt();
      selection.on(".zoom", null);
      zoomRef.current = null;
    };
  }, [width, height, period]);

  useEffect(() => {
    const svg = svgRef.current;
    const behavior = zoomRef.current;
    if (!svg || !behavior || resetKey === 0) return;
    animateHome(svg, behavior, width, period);
  }, [resetKey, width, period]);

  function zoomBy(factor: number) {
    const svg = svgRef.current;
    const behavior = zoomRef.current;
    if (!svg || !behavior) return;
    select(svg).transition().duration(220).call(behavior.scaleBy, factor);
  }

  function resetView() {
    const svg = svgRef.current;
    const behavior = zoomRef.current;
    if (!svg || !behavior) return;
    animateHome(svg, behavior, width, period);
  }

  function shapeAt(target: EventTarget): Shape | null {
    const el = (target as Element).closest?.("[data-id]");
    const id = el?.getAttribute("data-id");
    return (id && byId.get(id)?.shape) || null;
  }

  function handleClick(event: MouseEvent<SVGSVGElement>) {
    const shape = shapeAt(event.target);
    if (shape) onPick(shape);
  }

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    if (!onHover || event.pointerType !== "mouse") return;
    const shape = shapeAt(event.target);
    const id = shape?.id ?? null;
    if (id === hoverRef.current) return;
    hoverRef.current = id;
    onHover(shape);
  }

  function handlePointerLeave() {
    if (!onHover || hoverRef.current === null) return;
    hoverRef.current = null;
    onHover(null);
  }

  const state = { tiers, revealId, selectedId, flash, uid };
  // Markers go away once zooming in has made the country itself big enough to click.
  const needsMarker = (p: ProjectedShape) => p.area * k * k < MARKER_BELOW_AREA;
  const markers = projected.filter(
    (p) => p.anchor && needsMarker(p) && targetIds.has(p.shape.id),
  );
  const ringed = [revealId, selectedId]
    .map((id) => (id ? byId.get(id) : undefined))
    .filter((p): p is ProjectedShape => !!p?.anchor && p.area < RING_BELOW_AREA);

  // A map that repeats is drawn once for every copy that is in view. Each
  // entry is how many map widths a copy is moved sideways. Its key is the same
  // for as long as it stays in view, so panning never builds a copy twice.
  let turns = [0];
  let slots = 1;
  if (wrap) {
    const first = Math.floor(((-view.x - COPY_MARGIN) / k - wrap.left) / wrap.width);
    const last = Math.floor(((width - view.x + COPY_MARGIN) / k - wrap.left) / wrap.width);
    turns = Array.from({ length: last - first + 1 }, (_, i) => first + i);
    slots = Math.ceil((width + 2 * COPY_MARGIN) / wrap.width) + 1;
  }
  const copies = turns.map((turn) => ({ key: mod(turn, slots), dx: turn * (period ?? 0) }));
  const offsets = copies.map((copy) => copy.dx);
  // The hint circle and the rings are wider than the margin: the copy before
  // the first and the one after the last can reach into view with them.
  const reach = wrap
    ? [offsets[0] - wrap.width, ...offsets, offsets[offsets.length - 1] + wrap.width]
    : offsets;
  const shadeLeft = wrap ? wrap.left + reach[0] : 0;
  const shadeRight = wrap ? wrap.left + reach[reach.length - 1] + wrap.width : width;

  return (
    <div className="absolute inset-0">
      <svg
        ref={svgRef}
        className={passive ? "map-svg is-passive" : "map-svg"}
        width={width}
        height={height}
        role="img"
        aria-label={passive ? "Map" : "Map. Click a country to answer."}
        onClick={handleClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <defs>
          {/* Water is ruled with fine lines, as on an engraved map. */}
          <pattern id={`${uid}-sea`} width="6" height="6" patternUnits="userSpaceOnUse">
            <line className="map-sea-line" x1="0" y1="0.5" x2="6" y2="0.5" />
          </pattern>
          {/* Stripes and dots are sized in screen pixels, so they are scaled against the zoom. */}
          {MAP_COLORS.map((color, i) => (
            <Fragment key={color}>
              <pattern
                id={`${uid}-stripe-${i}`}
                width="7"
                height="7"
                patternUnits="userSpaceOnUse"
                patternTransform={`scale(${1 / k}) rotate(45)`}
              >
                <rect className="pattern-paper" width="7" height="7" />
                <rect width="7" height="3.5" fill={color} />
              </pattern>
              <pattern
                id={`${uid}-dot-${i}`}
                width="7"
                height="7"
                patternUnits="userSpaceOnUse"
                patternTransform={`scale(${1 / k}) rotate(45)`}
              >
                <rect className="pattern-paper" width="7" height="7" />
                <circle cx="3.5" cy="3.5" r="2" fill={color} />
              </pattern>
            </Fragment>
          ))}
        </defs>
        <rect className="map-sea" width={width} height={height} />
        <rect fill={`url(#${uid}-sea)`} width={width} height={height} />
        <g transform={`translate(${view.x},${view.y}) scale(${k})`}>
          {copies.map(({ key, dx }) => (
            <g key={key} transform={dx ? `translate(${dx},0)` : undefined}>
              <ContextLayer projected={projected} targetIds={targetIds} />
              <TargetLayer projected={projected} targetIds={targetIds} {...state} />
            </g>
          ))}

          {copies.map(({ key, dx }) => (
            <g key={key} transform={dx ? `translate(${dx},0)` : undefined}>
              {markers.map((p) => {
                const id = p.shape.id;
                const [cx, cy] = p.anchor!;
                return (
                  <g key={flash?.id === id ? `${id}:${flash.key}` : id} data-id={id}>
                    <circle className="marker-hit" cx={cx} cy={cy} r={14 / k} />
                    <circle
                      className={`marker${stateClass(id, state)}`}
                      style={stateStyle(p.shape, state)}
                      cx={cx}
                      cy={cy}
                      r={6 / k}
                    />
                  </g>
                );
              })}
            </g>
          ))}

          {spot && (
            <path
              className="map-shade"
              d={
                `M${shadeLeft},0H${shadeRight}V${height}H${shadeLeft}Z` +
                reach
                  .map(
                    (dx) =>
                      `M${spot.x + dx - spot.r},${spot.y}` +
                      `a${spot.r},${spot.r} 0 1,0 ${spot.r * 2},0` +
                      `a${spot.r},${spot.r} 0 1,0 ${-spot.r * 2},0Z`,
                  )
                  .join("")
              }
            />
          )}

          {ringed.map((p) =>
            reach.map((dx) => (
              <circle
                key={`${p.shape.id}:${dx}`}
                className="map-ring"
                cx={p.anchor![0] + dx}
                cy={p.anchor![1]}
                r={Math.max(p.radius + 10 / k, 18 / k)}
              />
            )),
          )}

          {labels.map((label) => {
            const p = byId.get(label.id);
            if (!p?.anchor) return null;
            const [ax, ay] = p.anchor;
            // Small shapes get their label above them so it doesn't cover them.
            const above =
              p.area * k * k < LABEL_ABOVE_BELOW_AREA ? Math.min(p.radius * k, 14) + 16 : 0;
            const half = label.text.length * 3.6 + 8;
            const screenX = (dx: number) => view.x + (ax + dx) * k;
            // Every copy of the country that is in view gets the label. When
            // none is, the nearest one does: its label then waits at the edge.
            let shown = offsets.filter((dx) => screenX(dx) >= 0 && screenX(dx) <= width);
            if (shown.length === 0) {
              shown = [period ? Math.round(((width / 2 - view.x) / k - ax) / period) * period : 0];
            }
            return shown.map((dx) => {
              // Nudge the label sideways if it would run off the edge of the map.
              const x = screenX(dx);
              const shift = Math.min(Math.max(x, half), Math.max(width - half, half)) - x;
              return (
                <g
                  key={`${label.id}:${dx}`}
                  transform={`translate(${ax + dx},${ay}) scale(${1 / k})`}
                >
                  <text
                    className={`map-label${label.tone === "bad" ? " tone-bad" : ""}`}
                    x={shift}
                    y={-above}
                  >
                    {label.text}
                  </text>
                </g>
              );
            });
          })}
        </g>
      </svg>

      <div className="absolute bottom-0 right-0 flex flex-col border-l border-t border-ink bg-paper">
        <button
          type="button"
          onClick={() => zoomBy(1.7)}
          disabled={k >= MAX_ZOOM}
          aria-label="Zoom in"
          className="grid h-11 w-11 place-items-center text-2xl leading-none hover:bg-tint disabled:text-line disabled:hover:bg-transparent"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1 / 1.7)}
          disabled={k <= 1}
          aria-label="Zoom out"
          className="grid h-11 w-11 place-items-center border-t border-ink text-2xl leading-none hover:bg-tint disabled:text-line disabled:hover:bg-transparent"
        >
          −
        </button>
        <button
          type="button"
          onClick={resetView}
          disabled={k === 1 && view.x === 0 && view.y === 0}
          aria-label="Reset view"
          className="grid h-11 w-11 place-items-center border-t border-ink hover:bg-tint disabled:text-line disabled:hover:bg-transparent"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
            <path d="M2 6V2h4M14 6V2h-4M2 10v4h4M14 10v4h-4" />
          </svg>
        </button>
      </div>
    </div>
  );
}
