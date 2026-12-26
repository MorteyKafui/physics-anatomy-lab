"use client";

/**
 * Light from hydrogen, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/light-from-hydrogen/build.mjs. The glowing tube, the grating, the light that leaves it and the
 * telescope that swings round the table are drawn here.
 *
 * It is controlled: the screen owns the set-up, and this reports how far the telescope is swung.
 */
import { useRef, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";

import { inkOf } from "../laser-and-slits/light";
import { iso, type Flat, type Projection } from "../sonometer/project";
import { HYDROGEN_ART as ART } from "./art";

/** A line of the light: where the grating sends it, degrees, and how bright it is, 0 to 1. */
export interface Ray {
  readonly id: string;
  readonly angle: number;
  /** nm. */
  readonly wavelength: number;
  readonly bright: number;
}
export interface SpectroscopeProps {
  readonly rays: readonly Ray[];
  /** Where the telescope is, degrees from straight on. */
  readonly angle: number;
  readonly reads: string;
  readonly labels: boolean;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** Swung to so many degrees. */
  readonly onSwing: (angle: number) => void;
}
/** nm to a colour. */
export const colourFor = (wavelength: number) => inkOf(wavelength * 1e-9);

type Spot = readonly [u: number, x: number, z: number];
const P: Projection = ART.P;
const f1 = (v: number) => Math.round(v * 10) / 10;
const at = ([u, x, z]: Spot): Flat => iso([x, -u, z], P);
const pair = (p: Flat) => p.map(f1).join(" ");
const line = (...spots: Spot[]) => `M${spots.map((s) => pair(at(s))).join("L")}`;
const closed = (points: readonly Flat[]) => `M${points.map(pair).join("L")}Z`;
const T = ART.table;
/** So far from the middle of the table, at so many degrees round toward the viewer. */
const out = (deg: number, r: number, z: number = T.beam, aside = 0): Spot => {
  const a = (deg * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [T.u + r * c - aside * s, T.x + r * s + aside * c, z];
};
/** The outline round some points. */
function hull(points: readonly Flat[]): Flat[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: Flat, a: Flat, b: Flat) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Flat[]) => {
    const kept: Flat[] = [];
    for (const q of list) {
      while (kept.length > 1 && turn(kept.at(-2)!, kept.at(-1)!, q) <= 0) kept.pop();
      kept.push(q);
    }
    return kept.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}
/** A ring round the telescope's axis. */
const ring = (deg: number, far: number, r: number): Flat[] =>
  Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * 2 * Math.PI;
    return at(out(deg, far, T.beam + r * Math.sin(a), r * Math.cos(a)));
  });
const drum = (deg: number, from: number, to: number, r: number) =>
  closed(hull([...ring(deg, from, r), ...ring(deg, to, r)]));
/** The telescope: how near the grating it begins, how long it is, and its eyepiece. */
const SCOPE = { from: 64, to: 136, r: 11, eye: 152, small: 7.5 };
/** The end that is seen: the near one while it points past the viewer, the far one else. */
const facing = (deg: number, far: number, r: number) => closed(ring(deg, far, r));

const L = ART.lamp;
/** The tube of gas: two wide ends and a narrow middle that glows most. */
const GLASS = (() => {
  const w = (r: number, z: number) => {
    const [x, y] = at([L.u, T.x, z]);
    return [x - r * 1.75, x + r * 1.75, y] as const;
  };
  const rows = [
    w(5.5, L.low),
    w(8, L.low + 4),
    w(8, L.low + 34),
    w(2.6, L.low + 42),
    w(2.6, L.high - 42),
    w(8, L.high - 34),
    w(8, L.high - 4),
    w(5.5, L.high),
  ];
  const left = rows.map(([a, , y]) => `${f1(a)} ${f1(y)}`);
  const right = rows.map(([, b, y]) => `${f1(b)} ${f1(y)}`).reverse();
  return `M${[...left, ...right].join("L")}Z`;
})();
const CORE = line([L.u, T.x, L.low + 8], [L.u, T.x, L.high - 8]);
/** The grating: a small sheet of glass across the light, in the middle of the table. */
const SHEET = closed(
  (
    [
      [-20, T.z + 5],
      [20, T.z + 5],
      [20, T.beam + 20],
      [-20, T.beam + 20],
    ] as const
  ).map(([x, z]) => at([T.u, T.x + x, z])),
);
const HOLDER = closed(
  (
    [
      [-22, T.z],
      [22, T.z],
      [22, T.z + 5],
      [-22, T.z + 5],
    ] as const
  ).map(([x, z]) => at([T.u, T.x + x, z])),
);
const RULES = Array.from({ length: 9 }, (_, i) =>
  line([T.u, T.x - 16 + i * 4, T.z + 9], [T.u, T.x - 16 + i * 4, T.beam + 16]),
).join("");

/** Drawn on a box's front in mm, from its top left corner, down it. */
const FACE = (() => {
  const b = ART.box;
  const [a, r, d] = [at([b.u0, b.x1, b.h]), at([b.u0 + 1, b.x1, b.h]), at([b.u0, b.x1, b.h - 1])];
  const n = (v: number) => Math.round(v * 1000) / 1000;
  return `matrix(${n(r[0] - a[0])} ${n(r[1] - a[1])} ${n(d[0] - a[0])} ${n(d[1] - a[1])} ${n(a[0])} ${n(a[1])})`;
})();
const never = () => () => {};
const DRAWN = { __html: ART.bench };

export function Spectroscope(props: SpectroscopeProps) {
  const { rays, angle, labels, pick, letters, onSwing } = props;
  const host = useRef<HTMLDivElement>(null);
  const held = useRef<{ from: number; angle: number } | null>(null);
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
  /** Which way round the table a place on the screen is, for something at the telescope's height. */
  const round = (e: PointerEvent) => {
    const [o, a, b] = [
      at([T.u, T.x, T.beam]),
      at([T.u + 1, T.x, T.beam]),
      at([T.u, T.x + 1, T.beam]),
    ];
    const [x, y] = place(e);
    const [ax, ay, bx, by] = [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]];
    const det = ax * by - ay * bx;
    const [dx, dy] = [x - o[0], y - o[1]];
    const [u, v] = [(dx * by - dy * bx) / det, (ax * dy - ay * dx) / det];
    return { angle: (Math.atan2(v, u) * 180) / Math.PI, far: Math.hypot(u, v) };
  };
  const onScope = (e: PointerEvent) => {
    const r = round(e);
    return r.far > 44 && r.far < 172 && Math.abs(r.angle - angle) * r.far < 24 * 57;
  };
  const drop = () => (held.current = null);
  const spots: Readonly<Record<string, Spot>> = {
    ...(ART.spots as unknown as Record<string, Spot>),
    grating: [T.u, T.x, T.beam + 20],
    telescope: out(angle, 104, T.beam + SCOPE.r),
  };
  const tags = !labels
    ? []
    : Object.entries(letters).flatMap(([group, letter]) => {
        const spot = spots[group];
        if (!spot) return [];
        const [x, y] = at(spot);
        return [{ group, letter, x: f1(x), y: f1(y - 13) }];
      });
  const away = angle < 24;
  return (
    <div
      ref={host}
      className="iso-stage lh-stage"
      data-pick={pick ?? undefined}
      style={
        {
          aspectRatio: `${ART.width} / ${ART.height}`,
          "--iso-ar": ART.width / ART.height,
        } as CSSProperties
      }
      onPointerDown={(e) => {
        if (e.button !== 0 || !onScope(e)) return;
        held.current = { from: round(e).angle, angle };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.stopPropagation();
      }}
      onPointerMove={(e) => {
        if (!held.current) {
          e.currentTarget.style.cursor = onScope(e) ? "grab" : "";
          return;
        }
        onSwing(held.current.angle + round(e).angle - held.current.from);
      }}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      {drawn && (
        <svg
          className="iso-svg lh-svg"
          viewBox={`0 0 ${ART.width} ${ART.height}`}
          role="img"
          aria-label={props.label}
        >
          <g dangerouslySetInnerHTML={DRAWN} />
          <g className="lh-part" data-kind="lamp">
            <path className="lh-glow" d={CORE} />
            <path className="lh-gas" d={GLASS} />
            <path className="lh-core" d={CORE} />
            <path className="lh-glass" d={GLASS} />
          </g>
          <path
            className="lh-ray"
            data-in=""
            d={line([ART.tube.to, T.x, T.beam], [T.u, T.x, T.beam])}
          />
          <g className="lh-part" data-kind="grating">
            <path className="lh-holder" d={HOLDER} />
            <path className="lh-sheet" d={SHEET} />
            <path className="lh-rules" d={RULES} />
          </g>
          <path className="lh-ray" data-in="" data-through="" d={line(out(0, 0), out(0, 60))} />
          {rays.map((r) => (
            <path
              key={r.id}
              className="lh-ray"
              data-ray={r.id}
              style={{
                stroke: colourFor(r.wavelength),
                opacity: 0.25 + 0.75 * Math.sqrt(r.bright),
              }}
              d={line(out(r.angle, 0), out(r.angle, 62))}
            />
          ))}
          <g className="lh-part" data-kind="telescope" data-scope="">
            <path className="lh-arm" d={line(out(angle, 20, 60), out(angle, 112, 60))} />
            <path
              className="lh-post"
              d={line(out(angle, 104, 60), out(angle, 104, T.beam - SCOPE.r))}
            />
            <path className="lh-scope" d={drum(angle, SCOPE.from, SCOPE.to, SCOPE.r)} />
            <path
              className="lh-scope"
              data-lip=""
              d={drum(angle, SCOPE.from, SCOPE.from + 7, SCOPE.r + 1.6)}
            />
            {away && <path className="lh-lens" d={facing(angle, SCOPE.from, SCOPE.r + 1.6)} />}
            <path className="lh-eye" d={drum(angle, SCOPE.to, SCOPE.eye, SCOPE.small)} />
            {!away && (
              <path className="lh-eye" data-face="" d={facing(angle, SCOPE.eye, SCOPE.small)} />
            )}
          </g>
          <g className="lh-part" data-kind="reader" transform={FACE}>
            <rect className="lh-lcd" x="10" y="10" width="94" height="28" rx="1.500" />
            <text className="lh-digits" data-big="" x="99" y="30" data-digits="angle">
              {props.reads}
            </text>
          </g>
          {tags.map((tag) => (
            <g key={tag.group} aria-hidden data-tag={tag.group}>
              <rect className="lh-letter-box" x={tag.x - 9} y={tag.y - 9} width="18" height="18" />
              <text className="lh-letter" x={tag.x} y={tag.y + 4.5}>
                {tag.letter}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
