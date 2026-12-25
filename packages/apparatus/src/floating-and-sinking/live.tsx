"use client";

/**
 * Floating and sinking, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/floating-and-sinking/build.mjs. The beaker, its liquid, the block and its thread change with
 * the set-up, so they are drawn here, back to front: the glass, what of the block is under, the liquid
 * over that, what stands out, and the front of the glass.
 *
 * It is controlled: the screen owns the set-up, and this reports how far down the block is dragged.
 */
import { useRef, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";

import { iso, type Flat, type Projection } from "../sonometer/project";
import { FLOAT_ART as ART } from "./art";

export const MATERIALS = ["cork", "pine", "ice", "polythene", "aluminium", "iron"] as const;
export type Material = (typeof MATERIALS)[number] | "unmarked";
export const LIQUIDS = ["ethanol", "oil", "water", "sea", "glycerol", "mercury"] as const;
export type Liquid = (typeof LIQUIDS)[number];

export interface FloatSetup {
  readonly material: Material;
  readonly liquid: Liquid;
  /** The block's height, cm. */
  readonly height: number;
  /** Its bottom below the surface, and how much of it is under, cm. */
  readonly depth: number;
  readonly under: number;
  /** It floats, so its thread is slack. */
  readonly slack: boolean;
}
export interface FloatFigureProps {
  readonly setup: FloatSetup;
  readonly newtons: string;
  readonly grams: string;
  readonly labels: boolean;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** Dragged by so many cm further down than it was when it was taken hold of. */
  readonly onDrag: (by: number, start: boolean) => void;
}
/** The block is as wide as it is deep, and the beaker's inside, cm. */
export const BLOCK_WIDE = 6;
export const BEAKER = { radius: 6.8, height: 16.5, filled: 13 } as const;
/** How far the liquid rises for each cm of the block that goes under. */
export const RISE = BLOCK_WIDE ** 2 / (Math.PI * BEAKER.radius ** 2);

type Spot = readonly [u: number, x: number, z: number];
type Pair = readonly [number, number];
const P: Projection = ART.P;
const f1 = (v: number) => Math.round(v * 10) / 10;
const at = ([u, x, z]: Spot): Flat => iso([x, -u, z], P);
const pair = (p: Flat) => p.map(f1).join(" ");
const line = (...spots: Spot[]) => `M${spots.map((s) => pair(at(s))).join("L")}`;
const FLOOR = ART.pan + 3;
const R = BEAKER.radius * 10;
const TOP = FLOOR + BEAKER.height * 10;
const MM = at([0, 0, 0])[1] - at([0, 0, 1])[1];

const circle = (r: number, z: number): Flat[] =>
  Array.from({ length: 64 }, (_, i) => {
    const a = (i / 64) * 2 * Math.PI;
    return at([r * Math.cos(a), r * Math.sin(a), z]);
  });
const ring = (r: number, z: number) => `M${circle(r, z).map(pair).join("L")}Z`;
/** A round body from z0 to z1: down its left side, round the front of its foot, and up its right. */
const body = (r: number, z0: number, z1: number) => {
  const [low, high] = [circle(r, z0), circle(r, z1)];
  const left = low.reduce((best, p, i) => (p[0] < low[best]![0] ? i : best), 0);
  const right = low.reduce((best, p, i) => (p[0] > low[best]![0] ? i : best), 0);
  const round = (points: Flat[], from: number, to: number, front: boolean) => {
    const way = [1, -1].find((step) => {
      const mid = points[(from + step * 8 + 64) % 64]!;
      return mid[1] > points[from]![1] === front;
    })!;
    const out: Flat[] = [];
    for (let i = from; i !== to; i = (i + way + 64) % 64) out.push(points[i]!);
    return [...out, points[to]!];
  };
  return `M${[...round(low, left, right, true), ...round(high, right, left, false)].map(pair).join("L")}Z`;
};

function Block({ u, x, z, kind }: Record<"u" | "x" | "z", Pair> & { kind: string }) {
  if (z[1] - z[0] < 0.05) return null;
  return (
    <g className="fl-block" data-block={kind}>
      <path
        data-side="left"
        d={`${line([u[0], x[0], z[0]], [u[0], x[1], z[0]], [u[0], x[1], z[1]], [u[0], x[0], z[1]])}Z`}
      />
      <path
        data-side="front"
        d={`${line([u[0], x[1], z[0]], [u[1], x[1], z[0]], [u[1], x[1], z[1]], [u[0], x[1], z[1]])}Z`}
      />
      <path
        data-side="top"
        d={`${line([u[0], x[0], z[1]], [u[1], x[0], z[1]], [u[1], x[1], z[1]], [u[0], x[1], z[1]])}Z`}
      />
    </g>
  );
}
/** Drawn on a face in mm: across it to the right, and down it. */
function onFace(o: Spot, right: Spot, down: Spot) {
  const [a, r, d] = [at(o), at(right), at(down)];
  const n = (v: number) => Math.round(v * 1000) / 1000;
  return `matrix(${n(r[0] - a[0])} ${n(r[1] - a[1])} ${n(d[0] - a[0])} ${n(d[1] - a[1])} ${n(a[0])} ${n(a[1])})`;
}
const { meter: M } = ART;
const FACE = onFace([-M.half, M.x1, M.z1], [1 - M.half, M.x1, M.z1], [-M.half, M.x1, M.z1 - 1]);
const LCD = onFace(
  [-44, 78, ART.scale.h + 0.6],
  [-43, 78, ART.scale.h + 0.6],
  [-44, 79, ART.scale.h + 0.6],
);
const MARKS = Array.from({ length: 11 }, (_, i) => {
  const z = FLOOR + 20 + i * 12;
  const long = i % 5 === 0 ? 15 : 9;
  // On the front of the glass, to the left of the middle.
  const a = (i: number) => at([-R * Math.sin(0.9 - i / R), R * Math.cos(0.9 - i / R), z]);
  return `M${pair(a(0))}L${pair(a(long / 2))}L${pair(a(long))}`;
}).join("");
const never = () => () => {};
const DRAWN = { bench: { __html: ART.bench }, arm: { __html: ART.armArt } };

export function FloatFigure(props: FloatFigureProps) {
  const { setup: s, labels, pick, letters, onDrag } = props;
  const host = useRef<HTMLDivElement>(null);
  const held = useRef<number | null>(null);
  // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline once.
  const drawn = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const surface = FLOOR + (BEAKER.filled + RISE * s.under) * 10;
  const low = surface - s.depth * 10;
  const high = low + s.height * 10;
  const half = BLOCK_WIDE * 5;
  const wide: Pair = [-half, half];
  const scale = () => ART.height / host.current!.getBoundingClientRect().height;
  const onBlock = (e: PointerEvent) => {
    const box = host.current!.getBoundingClientRect();
    const x = ((e.clientX - box.left) * ART.width) / box.width;
    const y = ((e.clientY - box.top) * ART.height) / box.height;
    const [cx, cy] = at([0, 0, (low + high) / 2]);
    return Math.abs(x - cx) < 78 && Math.abs(y - cy) < 34 + s.height * 5 * MM;
  };
  const drop = () => (held.current = null);
  const [tx, ty] = at([0, 0, high]);
  const [hx, hy] = at([0, 0, M.hook]);
  const thread = s.slack
    ? `M${pair([hx, hy])}C${f1(hx + 26)} ${f1(hy + (ty - hy) * 0.35)} ${f1(tx - 24)} ${f1(hy + (ty - hy) * 0.75)} ${pair([tx, ty])}`
    : `M${pair([hx, hy])}L${pair([tx, ty])}`;
  const tags = !labels
    ? []
    : Object.entries(letters).flatMap(([group, letter]) => {
        const spot: Spot | undefined =
          group === "block"
            ? [half, half, high]
            : group === "liquid"
              ? [-R * 0.86, 24, FLOOR + 30]
              : (ART.spots[group as keyof typeof ART.spots] as Spot | undefined);
        if (!spot) return [];
        const [x, y] = at(spot);
        return [{ group, letter, x: f1(x), y: f1(y - (group === "liquid" ? 0 : 16)) }];
      });
  return (
    <div
      ref={host}
      className="iso-stage fl-stage"
      data-pick={pick ?? undefined}
      style={
        {
          aspectRatio: `${ART.width} / ${ART.height}`,
          "--iso-ar": ART.width / ART.height,
        } as CSSProperties
      }
      onPointerDown={(e) => {
        if (e.button !== 0 || !onBlock(e)) return;
        held.current = e.clientY;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.stopPropagation();
        onDrag(0, true);
      }}
      onPointerMove={(e) => {
        if (held.current === null) {
          e.currentTarget.style.cursor = onBlock(e) ? "ns-resize" : "";
          return;
        }
        onDrag(((e.clientY - held.current) * scale()) / MM / 10, false);
      }}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      {drawn && (
        <svg
          className="iso-svg fl-svg"
          viewBox={`0 0 ${ART.width} ${ART.height}`}
          role="img"
          aria-label={props.label}
        >
          <g dangerouslySetInnerHTML={DRAWN.bench} />
          <g className="fl-part" data-kind="balance" transform={LCD}>
            <text className="fl-digits" x="72" y="15.500" data-digits="grams">
              {props.grams}
            </text>
          </g>
          <g className="fl-part" data-kind="liquid">
            <path className="fl-glass" data-back="" d={body(R + 2, ART.pan, TOP)} />
            <path className="fl-glass" d={ring(R + 2, TOP)} />
            <path
              className="fl-liquid"
              data-liquid={s.liquid}
              data-back=""
              d={body(R, FLOOR, surface)}
            />
          </g>
          <g className="fl-part" data-kind="block" data-under="">
            <Block u={wide} x={wide} z={[low, Math.min(high, surface)]} kind={s.material} />
          </g>
          <g className="fl-part" data-kind="liquid">
            <path className="fl-liquid" data-liquid={s.liquid} d={body(R, FLOOR, surface)} />
            <path className="fl-surface" data-liquid={s.liquid} d={ring(R, surface)} />
          </g>
          <g className="fl-part" data-kind="block">
            <Block u={wide} x={wide} z={[Math.max(low, surface), high]} kind={s.material} />
            <path className="fl-thread" data-slack={s.slack ? "" : undefined} d={thread} />
          </g>
          <g className="fl-part" data-kind="liquid">
            <path className="fl-shine" d={body(R + 2, ART.pan, TOP)} />
            <path className="fl-marks" d={MARKS} />
            <path
              className="fl-gleam"
              d={line([R * 0.82, R * 0.57, FLOOR + 12], [R * 0.82, R * 0.57, TOP - 12])}
            />
          </g>
          <g dangerouslySetInnerHTML={DRAWN.arm} />
          <g className="fl-part" data-kind="newtonmeter" transform={FACE}>
            <rect className="fl-lcd" x="3" y="11" width="28" height="15" rx="1" />
            <text className="fl-digits" data-small="" x="17" y="21.500" data-digits="newtons">
              {props.newtons}
            </text>
            <circle className="fl-button" cx="17" cy="42" r="5" />
          </g>
          {tags.map((tag) => (
            <g key={tag.group} aria-hidden data-tag={tag.group}>
              <rect className="fl-letter-box" x={tag.x - 9} y={tag.y - 9} width="18" height="18" />
              <text className="fl-letter" x={tag.x} y={tag.y + 4.5}>
                {tag.letter}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
