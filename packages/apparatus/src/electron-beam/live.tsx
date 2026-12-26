"use client";

/**
 * The electron beam, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/electron-beam/build.mjs. The glass tube with its gun, plates and screen, the beam on the
 * screen, the coils on both sides and the wires are drawn here, back to front.
 *
 * It is controlled: the screen owns the set-up, and this reports how the visitor turns a dial.
 */
import { useRef, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";

import { iso, type Flat, type Projection } from "../sonometer/project";
import { BEAM_ART as ART } from "./art";

export const SUPPLIES = ["gun", "plates", "current"] as const;
export type Supply = (typeof SUPPLIES)[number];
/** The screen, and the plates over and under it: mm. */
export const SCREEN = { long: 100, half: 25 } as const;

export interface BeamFigureProps {
  /** Places along the beam, mm: x from where it leaves the gun, y up from the middle. */
  readonly path: readonly (readonly [x: number, y: number])[];
  /** What each supply shows, and how far round its dial is, 0 to 1. */
  readonly shows: Readonly<Record<Supply, string>>;
  readonly dials: Readonly<Record<Supply, number>>;
  readonly labels: boolean;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** A supply's dial turned to a share of its way round. */
  readonly onDial: (supply: Supply, dial: number) => void;
}
type Spot = readonly [u: number, x: number, z: number];
const P: Projection = ART.P;
const f1 = (v: number) => Math.round(v * 10) / 10;
const at = ([u, x, z]: Spot): Flat => iso([x, -u, z], P);
const pair = (p: Flat) => p.map(f1).join(" ");
const line = (...spots: Spot[]) => `M${spots.map((s) => pair(at(s))).join("L")}`;
const closed = (points: readonly Flat[]) => `M${points.map(pair).join("L")}Z`;
const T = ART.tube;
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
/** A ring round the tube's axis, and one round the coils', which goes toward the viewer. */
const ring = (u: number, r: number): Flat[] =>
  Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * 2 * Math.PI;
    return at([u, r * Math.cos(a), T.z + r * Math.sin(a)]);
  });
const hoop = (x: number, r: number): Flat[] =>
  Array.from({ length: 64 }, (_, i) => {
    const a = (i / 64) * 2 * Math.PI;
    return at([T.u + r * Math.cos(a), x, T.z + r * Math.sin(a)]);
  });
const drum = (u0: number, u1: number, r: number) => closed(hull([...ring(u0, r), ...ring(u1, r)]));
/** The bulb is a ball: round from wherever it is seen. */
const BALL = (() => {
  const [x, y] = at([T.u, 0, T.z]);
  const r = Math.hypot(
    ...([0, 1] as const).map((i) => at([T.u, 0, T.z + 1])[i] - at([T.u, 0, T.z])[i]),
  );
  // Along the way we look nothing is shortened: a ball's outline is as large as the ball.
  const flat = r / Math.cos((24 * Math.PI) / 180);
  return { x: f1(x), y: f1(y), r: f1(T.r * flat) };
})();
const NECK = drum(T.from, T.u - T.r + 6, T.neck);
const coil = (x: number) => {
  const [r, t] = [ART.coil.r, ART.coil.thick];
  const [near, far] = [x + t, x - t];
  return {
    side: closed(hull([...hoop(near, r + t), ...hoop(far, r + t)])) + closed(hoop(far, r - t)),
    inner: closed(hoop(far, r - t)) + closed(hoop(near, r - t)),
    face: closed(hoop(near, r + t)) + closed(hoop(near, r - t)),
    wire: `${closed(hoop(near, r + 1.7))}${closed(hoop(near, r - 1.7))}`,
  };
};
const COILS = { back: coil(-ART.coil.x), front: coil(ART.coil.x) };
/** A place on the screen, from where the beam leaves the gun, mm. */
const onScreen = (x: number, y: number): Spot => [T.u - SCREEN.long / 2 + x, 0, T.z + y];
const SHEET = `${line(
  onScreen(0, -SCREEN.half),
  onScreen(SCREEN.long, -SCREEN.half),
  onScreen(SCREEN.long, SCREEN.half),
  onScreen(0, SCREEN.half),
)}Z`;
const GRID = [
  ...Array.from({ length: 9 }, (_, i) =>
    line(onScreen((i + 1) * 10, -SCREEN.half), onScreen((i + 1) * 10, SCREEN.half)),
  ),
  ...[-20, -10, 0, 10, 20].map((y) => line(onScreen(0, y), onScreen(SCREEN.long, y))),
].join("");
/** A plate over or under the screen: a thin sheet of metal, seen from a little above. */
const plate = (z: number) => {
  const [u0, u1, x] = [T.u - SCREEN.long / 2, T.u + SCREEN.long / 2, 17];
  return {
    top: `${line([u0, -x, z], [u1, -x, z], [u1, x, z], [u0, x, z])}Z`,
    edge: `${line([u0, x, z - 2], [u1, x, z - 2], [u1, x, z], [u0, x, z])}Z`,
  };
};
const PLATES = { over: plate(T.z + SCREEN.half + 3), under: plate(T.z - SCREEN.half - 1) };

/** Drawn on a box's front in mm, from its top left corner, down it. */
const front = (b: { u0: number; x1: number; h: number }) => {
  const [a, r, d] = [at([b.u0, b.x1, b.h]), at([b.u0 + 1, b.x1, b.h]), at([b.u0, b.x1, b.h - 1])];
  const n = (v: number) => Math.round(v * 1000) / 1000;
  return `matrix(${n(r[0] - a[0])} ${n(r[1] - a[1])} ${n(d[0] - a[0])} ${n(d[1] - a[1])} ${n(a[0])} ${n(a[1])})`;
};
const DIAL = { x: 93, y: 23, r: 12 };
const pointer = (dial: number) => -135 + 270 * dial;
const wire = (from: Spot, to: Spot, c1: Flat, c2: Flat) => {
  const [a, b] = [at(from), at(to)];
  return `M${pair(a)}C${pair([a[0] + c1[0], a[1] + c1[1]])} ${pair([b[0] + c2[0], b[1] + c2[1]])} ${pair(b)}`;
};
const top = (s: Supply, along: number): Spot => {
  const b = ART.boxes[s];
  return [b.u0 + along, b.x0 + 9, b.h];
};
const WIRES = {
  gun: wire([T.from - 6, 0, T.z], top("gun", 26), [-30, 20], [-6, -60]),
  plates: wire([T.u - 40, 40, 13], top("plates", 60), [-20, 6], [0, -20]),
  current: wire([T.u + 52, 34, 8], top("current", 44), [30, 10], [-4, -40]),
};
const never = () => () => {};
const DRAWN = { __html: ART.bench };

export function BeamFigure(props: BeamFigureProps) {
  const { path, labels, pick, letters, onDial } = props;
  const host = useRef<HTMLDivElement>(null);
  const held = useRef<{ x: number; dial: number; supply: Supply } | null>(null);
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
  const under = (e: PointerEvent) => {
    const [x, y] = place(e);
    return SUPPLIES.find((s) => {
      const b = ART.boxes[s];
      const [cx, cy] = at([b.u0 + DIAL.x, b.x1, b.h - DIAL.y]);
      return Math.hypot(x - cx, y - cy) < 38;
    });
  };
  const drop = () => (held.current = null);
  const spots: Readonly<Record<string, Spot>> = {
    ...(ART.spots as unknown as Record<string, Spot>),
    tube: [T.u - 96, 0, T.z + T.neck],
    screen: onScreen(88, SCREEN.half + 6),
    coils: [T.u, -ART.coil.x, T.z + ART.coil.r + 4],
  };
  const tags = !labels
    ? []
    : Object.entries(letters).flatMap(([group, letter]) => {
        const spot = spots[group];
        if (!spot) return [];
        const [x, y] = at(spot);
        return [{ group, letter, x: f1(x), y: f1(y - 13) }];
      });
  const beam = line([T.from + 58, 0, T.z], ...path.map(([x, y]) => onScreen(x, y)));
  const [ex, ey] = at(onScreen(...path.at(-1)!));
  return (
    <div
      ref={host}
      className="iso-stage eb-stage"
      data-pick={pick ?? undefined}
      style={
        {
          aspectRatio: `${ART.width} / ${ART.height}`,
          "--iso-ar": ART.width / ART.height,
        } as CSSProperties
      }
      onPointerDown={(e) => {
        const supply = e.button === 0 ? under(e) : undefined;
        if (!supply) return;
        held.current = { x: place(e)[0], dial: props.dials[supply], supply };
        e.currentTarget.setPointerCapture(e.pointerId);
        e.stopPropagation();
      }}
      onPointerMove={(e) => {
        if (!held.current) {
          e.currentTarget.style.cursor = under(e) ? "ew-resize" : "";
          return;
        }
        const dial = held.current.dial + (place(e)[0] - held.current.x) / 320;
        onDial(held.current.supply, Math.max(0, Math.min(1, dial)));
      }}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      {drawn && (
        <svg
          className="iso-svg eb-svg"
          viewBox={`0 0 ${ART.width} ${ART.height}`}
          role="img"
          aria-label={props.label}
        >
          <g dangerouslySetInnerHTML={DRAWN} />
          <g className="eb-part" data-kind="coils">
            <path className="eb-coil" fillRule="evenodd" d={COILS.back.side} />
            <path className="eb-coil" data-inner="" fillRule="evenodd" d={COILS.back.inner} />
            <path className="eb-coil" data-face="" fillRule="evenodd" d={COILS.back.face} />
          </g>
          <g className="eb-part" data-kind="tube">
            <circle className="eb-glass" cx={BALL.x} cy={BALL.y} r={BALL.r} />
            <path className="eb-glass" d={NECK} />
            <path className="eb-gun" d={drum(T.from + 14, T.from + 58, 9)} />
            <path className="eb-gun" data-face="" d={closed(ring(T.from + 14, 9))} />
          </g>
          <g className="eb-part" data-kind="screen">
            <path className="eb-plate" d={PLATES.under.top} />
            <path className="eb-plate" data-edge="" d={PLATES.under.edge} />
            <path className="eb-sheet" d={SHEET} />
            <path className="eb-grid" d={GRID} />
            <path className="eb-beam" data-glow="" d={beam} />
            <path className="eb-beam" data-beam="" d={beam} />
            <circle className="eb-spot" cx={f1(ex)} cy={f1(ey)} r="3" />
            <path className="eb-plate" d={PLATES.over.top} />
            <path className="eb-plate" data-edge="" d={PLATES.over.edge} />
          </g>
          <g className="eb-part" data-kind="tube">
            <path className="eb-shine" d={NECK} />
            <circle className="eb-shine" cx={BALL.x} cy={BALL.y} r={BALL.r} />
            <path
              className="eb-gleam"
              d={`M${f1(BALL.x - BALL.r * 0.62)} ${f1(BALL.y - BALL.r * 0.56)}A${f1(BALL.r * 0.84)} ${f1(BALL.r * 0.84)} 0 0 1 ${f1(BALL.x - BALL.r * 0.1)} ${f1(BALL.y - BALL.r * 0.83)}`}
            />
            <path className="eb-cap" d={drum(T.from - 8, T.from + 6, T.neck + 1)} />
            <path className="eb-cap" data-face="" d={closed(ring(T.from - 8, T.neck + 1))} />
          </g>
          <g className="eb-part" data-kind="coils">
            <path className="eb-coil" fillRule="evenodd" d={COILS.front.side} />
            <path className="eb-coil" data-inner="" fillRule="evenodd" d={COILS.front.inner} />
            <path className="eb-coil" data-face="" fillRule="evenodd" d={COILS.front.face} />
            <path className="eb-turns" d={COILS.front.wire} />
          </g>
          {SUPPLIES.map((s) => (
            <path key={s} className="eb-wire" d={WIRES[s]} />
          ))}
          {SUPPLIES.map((s) => (
            <g key={s} className="eb-part" data-kind={s} transform={front(ART.boxes[s])}>
              <rect className="eb-lcd" x="6" y="11" width="70" height="24" rx="1.500" />
              <text className="eb-digits" x="73" y="28" data-digits={s}>
                {props.shows[s]}
              </text>
              <circle className="eb-dial" cx={DIAL.x} cy={DIAL.y} r={DIAL.r} />
              <path
                className="eb-pointer"
                data-dial={s}
                d={`M${DIAL.x} ${DIAL.y - 4}V${DIAL.y - 10}`}
                transform={`rotate(${f1(pointer(props.dials[s]))} ${DIAL.x} ${DIAL.y})`}
              />
            </g>
          ))}
          {tags.map((tag) => (
            <g key={tag.group} aria-hidden data-tag={tag.group}>
              <rect className="eb-letter-box" x={tag.x - 9} y={tag.y - 9} width="18" height="18" />
              <text className="eb-letter" x={tag.x} y={tag.y + 4.5}>
                {tag.letter}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
