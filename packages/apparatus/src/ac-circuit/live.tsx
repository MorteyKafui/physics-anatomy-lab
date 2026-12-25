"use client";

/**
 * The A.C. circuit, live (Simulations, ADR 0049): the Anatomy figure from figures/ac-circuit/build.mjs.
 * What the screens show, the dial's pointer and the wires follow the set-up, so they are drawn here.
 *
 * It is controlled: the screen owns the set-up, and this reports how the visitor turns the dial.
 */
import { useRef, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";

import { iso, type Flat, type Projection } from "../sonometer/project";
import { AC_ART as ART } from "./art";

export type Parts = "resistor" | "coil" | "capacitor" | "all";
export const hasCoil = (p: Parts) => p === "coil" || p === "all";
export const hasCan = (p: Parts) => p === "capacitor" || p === "all";

export interface AcFigureProps {
  readonly parts: Parts;
  readonly hertz: string;
  readonly volts: string;
  readonly amps: string;
  /** How far round the dial is, 0 to 1. */
  readonly dial: number;
  /** The two traces: volts at a share of the way across the screen, 0 to 1. */
  readonly supply: (across: number) => number;
  readonly resistor: (across: number) => number;
  readonly labels: boolean;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** The dial turned to a share of its way round. */
  readonly onDial: (dial: number) => void;
}
/** The oscilloscope's screen: 10 squares across and 8 up. */
export const SCREEN = { across: 10, up: 8, voltsEach: 5, msEach: 2 } as const;

type Spot = readonly [u: number, x: number, z: number];
const P: Projection = ART.P;
const f1 = (v: number) => Math.round(v * 10) / 10;
const at = ([u, x, z]: Spot): Flat => iso([x, -u, z], P);
const pair = (p: Flat) => p.map(f1).join(" ");
const SQUARE = 11;

/** Drawn on a face in mm: across it to the right, and down it. */
function onFace(o: Spot, right: Spot, down: Spot) {
  const [a, r, d] = [at(o), at(right), at(down)];
  const n = (v: number) => Math.round(v * 1000) / 1000;
  return `matrix(${n(r[0] - a[0])} ${n(r[1] - a[1])} ${n(d[0] - a[0])} ${n(d[1] - a[1])} ${n(a[0])} ${n(a[1])})`;
}
/** From the top left corner of a box's front. */
const front = (b: { u0: number; x1: number; h: number }) =>
  onFace([b.u0, b.x1, b.h], [b.u0 + 1, b.x1, b.h], [b.u0, b.x1, b.h - 1]);
const FRONTS = { supply: front(ART.supply), scope: front(ART.scope) };
const TOP = (() => {
  const { u0, x1, h } = ART.ammeter;
  const x = x1 - 28;
  return onFace([u0 + 6, x, h + 0.5], [u0 + 7, x, h + 0.5], [u0 + 6, x + 1, h + 0.5]);
})();
const GRID = [
  ...Array.from({ length: SCREEN.across + 1 }, (_, i) => `M${i * SQUARE} 0V${SCREEN.up * SQUARE}`),
  ...Array.from({ length: SCREEN.up + 1 }, (_, i) => `M0 ${i * SQUARE}H${SCREEN.across * SQUARE}`),
].join("");
const trace = (volts: (across: number) => number) =>
  `M${Array.from({ length: 241 }, (_, i) => {
    const x = (i / 240) * SCREEN.across * SQUARE;
    const y = (SCREEN.up / 2 - volts(i / 240) / SCREEN.voltsEach) * SQUARE;
    return `${f1(x)} ${f1(y)}`;
  }).join("L")}`;
/** The dial turns three quarters of the way round. */
const DIAL = { x: 90, y: 36, r: 15, from: -135, to: 135 };
const pointer = (dial: number) => DIAL.from + (DIAL.to - DIAL.from) * dial;
const TICKS = Array.from({ length: 11 }, (_, i) => {
  const a = ((pointer(i / 10) - 90) * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return `M${f1(DIAL.x + c * 17.5)} ${f1(DIAL.y + s * 17.5)}L${f1(DIAL.x + c * 20)} ${f1(DIAL.y + s * 20)}`;
}).join("");

/** A wire that rises a little between its two ends. */
const wire = (from: Spot, to: Spot, lift: number) => {
  const [a, b] = [at(from), at(to)];
  const by = (b[0] - a[0]) * 0.15;
  return `M${pair(a)}C${pair([a[0] + by, a[1] - lift])} ${pair([b[0] - by, b[1] - lift])} ${pair(b)}`;
};
const E = ART.ends;
/** From the ammeter back to the supply, along the bench behind the parts. */
const BACK = (() => {
  const [a, b] = [at(E.ammeter[1]), at(E.supply[0])];
  const [c, d] = [at([96, 2, 1]), at([-66, 2, 1])];
  return `M${pair(a)}C${pair([a[0] + 4, a[1] - 34])} ${pair([c[0] + 62, c[1] - 22])} ${pair(c)}L${pair(d)}C${pair([d[0] - 34, d[1] + 5])} ${pair([b[0] - 8, b[1] + 48])} ${pair(b)}`;
})();
/** From the supply to the resistor, down the side of the case and clear of its screens. */
const OUT = (() => {
  const [a, b] = [at(E.supply[1]), at(E.resistor[0])];
  return `M${pair(a)}C${pair([a[0] - 34, a[1] + 16])} ${pair([a[0] - 26, b[1] + 6])} ${pair(b)}`;
})();
function Wire({ d, red, thin }: { d: string; red?: boolean; thin?: boolean }) {
  return (
    <>
      <path
        className="ac-wire"
        data-red={red ? "" : undefined}
        data-thin={thin ? "" : undefined}
        d={d}
      />
      <path className="ac-shine" d={d} />
    </>
  );
}
const never = () => () => {};
const DRAWN = {
  bench: { __html: ART.bench },
  coil: { __html: ART.coil },
  can: { __html: ART.can },
};

export function AcFigure(props: AcFigureProps) {
  const { parts, labels, pick, letters, onDial } = props;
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
    return Math.hypot(x - cx, y - cy) < 46;
  };
  const drop = () => (held.current = null);
  // Round the circuit: each part there is, from its left end to its right.
  const chain = [
    E.resistor,
    ...(hasCoil(parts) ? [E.coil] : []),
    ...(hasCan(parts) ? [E.can] : []),
    E.ammeter,
  ];
  const tags = !labels
    ? []
    : Object.entries(letters).flatMap(([group, letter]) => {
        const spot = ART.spots[group as keyof typeof ART.spots] as Spot | undefined;
        if (!spot || (group === "coil" && !hasCoil(parts)) || (group === "can" && !hasCan(parts)))
          return [];
        const [x, y] = at(spot);
        return [{ group, letter, x: f1(x), y: f1(y - 16) }];
      });
  return (
    <div
      ref={host}
      className="iso-stage ac-stage"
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
          className="iso-svg ac-svg"
          viewBox={`0 0 ${ART.width} ${ART.height}`}
          role="img"
          aria-label={props.label}
        >
          <g dangerouslySetInnerHTML={DRAWN.bench} />
          <g className="ac-part" data-kind="supply" transform={FRONTS.supply}>
            <rect className="ac-lcd" x="17" y="14" width="51" height="21" rx="1.5" />
            <text className="ac-digits" x="65" y="29.5" data-digits="hertz">
              {props.hertz}
            </text>
            <rect className="ac-lcd" x="17" y="41" width="51" height="17" rx="1.5" />
            <text className="ac-digits" data-small="" x="65" y="53.5" data-digits="volts">
              {props.volts}
            </text>
            <path className="ac-ticks" d={TICKS} />
            <circle className="ac-dial" cx={DIAL.x} cy={DIAL.y} r={DIAL.r} />
            <path
              className="ac-pointer"
              data-dial=""
              d={`M${DIAL.x} ${DIAL.y - 5}V${DIAL.y - 13}`}
              transform={`rotate(${f1(pointer(props.dial))} ${DIAL.x} ${DIAL.y})`}
            />
          </g>
          <g className="ac-part" data-kind="scope" transform={FRONTS.scope}>
            <rect className="ac-screen" x="7" y="10" width="116" height="94" rx="2" />
            <g transform="translate(10 13)">
              <path className="ac-grid" d={GRID} />
              <path className="ac-trace" data-trace="supply" d={trace(props.supply)} />
              <path className="ac-trace" data-trace="resistor" d={trace(props.resistor)} />
            </g>
            {[24, 48, 72].map((y) => (
              <g key={y}>
                <circle className="ac-dial" cx="138" cy={y} r="7" />
                <path className="ac-pointer" d={`M138 ${y - 2}V${y - 6}`} />
              </g>
            ))}
          </g>
          <g className="ac-part" data-kind="ammeter" transform={TOP}>
            <text className="ac-digits" data-small="" x="45.5" y="14.5" data-digits="amps">
              {props.amps}
            </text>
          </g>
          <Wire d={BACK} />
          <Wire d={wire([ART.scope.u0 + 12, ART.scope.x1, 6], E.resistor[1], 12)} thin />
          {hasCoil(parts) && <g dangerouslySetInnerHTML={DRAWN.coil} />}
          {hasCan(parts) && <g dangerouslySetInnerHTML={DRAWN.can} />}
          {chain.slice(1).map((next, i) => {
            const from = chain[i]![1];
            return (
              <Wire
                key={i}
                d={wire(from, next[0], 10 + 0.12 * Math.abs(next[0][0] - from[0]))}
                red
              />
            );
          })}
          <Wire d={OUT} red />
          {tags.map((tag) => (
            <g key={tag.group} aria-hidden data-tag={tag.group}>
              <rect className="ac-letter-box" x={tag.x - 9} y={tag.y - 9} width="18" height="18" />
              <text className="ac-letter" x={tag.x} y={tag.y + 4.5}>
                {tag.letter}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
