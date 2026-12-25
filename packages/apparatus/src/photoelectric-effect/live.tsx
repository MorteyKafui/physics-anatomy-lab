"use client";

/**
 * The photoelectric effect, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/photoelectric-effect/build.mjs. The glass, the two plates in it, the light and the wires are
 * drawn here. The plate the light falls on is on the right, and the collector on the left.
 *
 * It is controlled: the screen owns the set-up, and this reports how the visitor turns the dial.
 */
import { useRef, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";

import { inkOf } from "../laser-and-slits/light";
import { iso, type Flat, type Projection } from "../sonometer/project";
import { PHOTO_ART as ART } from "./art";

export const PLATES = ["potassium", "sodium", "calcium", "zinc", "copper", "platinum"] as const;
export type Metal = (typeof PLATES)[number] | "unmarked";

export interface PhotoFigureProps {
  /** nm. */
  readonly wavelength: number;
  /** 0 to 1. */
  readonly bright: number;
  readonly plate: Metal;
  readonly collector: Metal;
  readonly volts: string;
  /** How far round the supply's dial is, 0 to 1. */
  readonly dial: number;
  readonly current: string;
  readonly labels: boolean;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** The dial turned to a share of its way round. */
  readonly onDial: (dial: number) => void;
}
/** What the eye can see, nm. */
export const SEEN = [380, 750] as const;
/** The light's colour; ultraviolet has none, and is drawn as a pale violet. */
export const inkFor = (wavelength: number) =>
  wavelength < SEEN[0] ? "#b9a3ff" : inkOf(wavelength * 1e-9);

type Spot = readonly [u: number, x: number, z: number];
const P: Projection = ART.P;
const f1 = (v: number) => Math.round(v * 10) / 10;
const at = ([u, x, z]: Spot): Flat => iso([x, -u, z], P);
const pair = (p: Flat) => p.map(f1).join(" ");
const closed = (points: readonly Flat[]) => `M${points.map(pair).join("L")}Z`;
const { z: Z, r: R, half: HALF } = ART.tube;
const STEPS = 48;
/** A ring round the tube's axis. */
const ring = (u: number, r: number): Flat[] =>
  Array.from({ length: STEPS }, (_, i) => {
    const a = (i / STEPS) * 2 * Math.PI;
    return at([u, r * Math.cos(a), Z + r * Math.sin(a)]);
  });
/** The outline round some points. */
function hull(points: readonly Flat[]): Flat[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: Flat, a: Flat, b: Flat) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Flat[]) => {
    const out: Flat[] = [];
    for (const q of list) {
      while (out.length > 1 && turn(out.at(-2)!, out.at(-1)!, q) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}
const drum = (u0: number, u1: number, r: number) => closed(hull([...ring(u0, r), ...ring(u1, r)]));
/** The glass: a drum with rounded ends. */
const GLASS = closed(
  hull(
    [
      [-HALF, 0.55],
      [-HALF + 7, 0.86],
      [-HALF + 18, 1],
      [HALF - 18, 1],
      [HALF - 7, 0.86],
      [HALF, 0.55],
    ].flatMap(([u, s]) => ring(u!, R * s!)),
  ),
);
const PLATE = { u: ART.plate.u, r: 25, thick: 3 };
const COLLECTOR = { u: -ART.plate.u, r: 24, hole: 15, thick: 3 };
/** The beam: from the lamp's mouth to the face of the plate. */
const MOUTH = 14;
const BEAM = (() => {
  const { u, z, aim } = ART.lamp;
  const [c, s] = [aim[0]!, aim[1]!];
  // Round the way it points: one direction toward the viewer, one across it in the tube's plane.
  const mouth = Array.from({ length: 28 }, (_, i): Flat => {
    const a = (i / 28) * 2 * Math.PI;
    const [m, n] = [MOUTH * Math.cos(a), MOUTH * Math.sin(a)];
    return at([u - s * n, m, z + c * n]);
  });
  return closed(hull([...mouth, ...ring(PLATE.u - PLATE.thick / 2, PLATE.r * 0.72)]));
})();

/** Drawn on a box's front in mm, from its top left corner, down it. */
const front = (b: { u0: number; x1: number; h: number }) => {
  const [a, r, d] = [at([b.u0, b.x1, b.h]), at([b.u0 + 1, b.x1, b.h]), at([b.u0, b.x1, b.h - 1])];
  const n = (v: number) => Math.round(v * 1000) / 1000;
  return `matrix(${n(r[0] - a[0])} ${n(r[1] - a[1])} ${n(d[0] - a[0])} ${n(d[1] - a[1])} ${n(a[0])} ${n(a[1])})`;
};
const FACE = { supply: front(ART.supply), meter: front(ART.meter) };
const DIAL = { x: 86, y: 29, r: 13 };
const pointer = (dial: number) => -135 + 270 * dial;
const wire = (from: Spot, to: Spot, c1: Flat, c2: Flat) => {
  const [a, b] = [at(from), at(to)];
  return `M${pair(a)}C${pair([a[0] + c1[0], a[1] + c1[1]])} ${pair([b[0] + c2[0], b[1] + c2[1]])} ${pair(b)}`;
};
const top = (b: { x0: number; h: number }, u: number): Spot => [u, b.x0 + 12, b.h];
const WIRES = {
  /** From the collector's end to the supply, from the supply to the meter, and back to the plate. */
  collector: wire([-HALF, 0, Z], top(ART.supply, -160), [-46, 6], [-10, -46]),
  between: wire([ART.supply.u1, 40, 12], [ART.meter.u0, 40, 12], [34, 26], [-34, 26]),
  plate: wire([HALF, 0, Z], top(ART.meter, 160), [46, 4], [14, -52]),
};
const never = () => () => {};
const DRAWN = { bench: { __html: ART.bench }, lamp: { __html: ART.lampArt } };

export function PhotoFigure(props: PhotoFigureProps) {
  const { labels, pick, letters, onDial, bright } = props;
  const host = useRef<HTMLDivElement>(null);
  const held = useRef<{ x: number; dial: number } | null>(null);
  // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline once.
  const drawn = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const place = (e: PointerEvent): Flat => {
    const box = host.current!.getBoundingClientRect();
    return [
      ((e.clientX - box.left) * ART.width) / box.width,
      ((e.clientY - box.top) * ART.height) / box.height,
    ];
  };
  const onIt = (e: PointerEvent) => {
    const [x, y] = place(e);
    const [cx, cy] = at([ART.supply.u0 + DIAL.x, ART.supply.x1, ART.supply.h - DIAL.y]);
    return Math.hypot(x - cx, y - cy) < 42;
  };
  const drop = () => (held.current = null);
  const spots: Readonly<Record<string, Spot>> = {
    ...(ART.spots as unknown as Record<string, Spot>),
    tube: [4, 0, Z + R],
    plate: [PLATE.u + 14, 0, Z + PLATE.r + 6],
    collector: [COLLECTOR.u - 8, 0, Z + COLLECTOR.r + 6],
  };
  const tags = !labels
    ? []
    : Object.entries(letters).flatMap(([group, letter]) => {
        const spot = spots[group];
        if (!spot) return [];
        const [x, y] = at(spot);
        return [{ group, letter, x: f1(x), y: f1(y - 14) }];
      });
  const ink = inkFor(props.wavelength);
  const unseen = props.wavelength < SEEN[0];
  return (
    <div
      ref={host}
      className="iso-stage pe-stage"
      data-pick={pick ?? undefined}
      style={
        {
          aspectRatio: `${ART.width} / ${ART.height}`,
          "--iso-ar": ART.width / ART.height,
        } as CSSProperties
      }
      onPointerDown={(e) => {
        if (e.button !== 0 || !onIt(e)) return;
        held.current = { x: place(e)[0], dial: props.dial };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.stopPropagation();
      }}
      onPointerMove={(e) => {
        if (!held.current) {
          e.currentTarget.style.cursor = onIt(e) ? "ew-resize" : "";
          return;
        }
        const dial = held.current.dial + (place(e)[0] - held.current.x) / 320;
        onDial(Math.max(0, Math.min(1, dial)));
      }}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      {drawn && (
        <svg
          className="iso-svg pe-svg"
          viewBox={`0 0 ${ART.width} ${ART.height}`}
          role="img"
          aria-label={props.label}
        >
          <g dangerouslySetInnerHTML={DRAWN.bench} />
          <path className="pe-wire" d={WIRES.between} />
          <path className="pe-wire" d={WIRES.plate} />
          <path className="pe-wire" data-red="" d={WIRES.collector} />
          <g className="pe-part" data-kind="tube">
            <path className="pe-glass" d={GLASS} />
            <path className="pe-cap" d={drum(HALF - 6, HALF + 6, 13)} />
          </g>
          <g className="pe-part" data-kind="plate">
            <path
              className="pe-rod"
              d={`M${pair(at([PLATE.u, 0, Z]))}L${pair(at([HALF, 0, Z]))}`}
            />
            <path
              className="pe-metal"
              data-metal={props.plate}
              data-rim=""
              d={drum(PLATE.u - PLATE.thick, PLATE.u, PLATE.r)}
            />
            <path
              className="pe-metal"
              data-metal={props.plate}
              d={closed(ring(PLATE.u - PLATE.thick, PLATE.r))}
            />
            <path
              className="pe-lit"
              style={{ fill: ink, opacity: 0.75 * Math.sqrt(bright) }}
              d={closed(ring(PLATE.u - PLATE.thick, PLATE.r * 0.72))}
            />
          </g>
          {bright > 0 && (
            <path
              className="pe-beam"
              data-unseen={unseen ? "" : undefined}
              style={{ fill: ink, stroke: ink, fillOpacity: 0.1 + 0.4 * Math.sqrt(bright) }}
              d={BEAM}
            />
          )}
          <g className="pe-part" data-kind="collector">
            <path
              className="pe-metal"
              data-metal={props.collector}
              data-rim=""
              d={drum(COLLECTOR.u - COLLECTOR.thick, COLLECTOR.u, COLLECTOR.r)}
            />
            <path
              className="pe-metal"
              data-metal={props.collector}
              fillRule="evenodd"
              d={
                closed(ring(COLLECTOR.u - COLLECTOR.thick, COLLECTOR.r)) +
                closed(ring(COLLECTOR.u - COLLECTOR.thick, COLLECTOR.hole))
              }
            />
            <path
              className="pe-rod"
              d={`M${pair(at([-HALF, 0, Z]))}L${pair(at([COLLECTOR.u - 14, 0, Z]))}M${pair(at([COLLECTOR.u - 14, 0, Z]))}L${pair(at([COLLECTOR.u - 3, 0, Z + 19]))}M${pair(at([COLLECTOR.u - 14, 0, Z]))}L${pair(at([COLLECTOR.u - 3, 0, Z - 19]))}`}
            />
          </g>
          <g className="pe-part" data-kind="tube">
            <path className="pe-shine" d={GLASS} />
            <path
              className="pe-gleam"
              d={`M${pair(at([-HALF + 26, R * 0.5, Z + R * 0.8]))}L${pair(at([HALF - 40, R * 0.5, Z + R * 0.8]))}`}
            />
            <path className="pe-cap" d={drum(-HALF - 6, -HALF + 6, 13)} />
            <path className="pe-cap" data-face="" d={closed(ring(-HALF - 6, 13))} />
          </g>
          <g className="pe-part" data-kind="supply" transform={FACE.supply}>
            <rect className="pe-lcd" x="6" y="15" width="62" height="26" rx="1.500" />
            <text className="pe-digits" x="65" y="33" data-digits="volts">
              {props.volts}
            </text>
            <circle className="pe-dial" cx={DIAL.x} cy={DIAL.y} r={DIAL.r} />
            <path
              className="pe-pointer"
              data-dial=""
              d={`M${DIAL.x} ${DIAL.y - 4}V${DIAL.y - 11}`}
              transform={`rotate(${f1(pointer(props.dial))} ${DIAL.x} ${DIAL.y})`}
            />
          </g>
          <g className="pe-part" data-kind="meter" transform={FACE.meter}>
            <rect className="pe-lcd" x="7" y="11" width="86" height="27" rx="1.500" />
            <text className="pe-digits" data-big="" x="89" y="30.500" data-digits="current">
              {props.current}
            </text>
          </g>
          <g dangerouslySetInnerHTML={DRAWN.lamp} />
          {tags.map((tag) => (
            <g key={tag.group} aria-hidden data-tag={tag.group}>
              <rect className="pe-letter-box" x={tag.x - 9} y={tag.y - 9} width="18" height="18" />
              <text className="pe-letter" x={tag.x} y={tag.y + 4.5}>
                {tag.letter}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
