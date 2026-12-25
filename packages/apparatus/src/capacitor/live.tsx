"use client";

/**
 * The capacitor's two benches, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/capacitor/build.mjs. The plates, what is between them and the wires are drawn here, because
 * they change size; the meters hear the run's clock and show each moment of it.
 *
 * It is controlled: the screen owns the set-up, and this reports what the visitor drags or presses.
 */
import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent,
} from "react";

import { iso, translateAlong, type Flat, type Projection } from "../sonometer/project";
import { CAPACITOR_ART as ART } from "./art";

export type Slab = "air" | "polythene" | "glass";
export type Way = "charge" | "empty";
export type CapacitorSetup =
  | {
      readonly kind: "plates";
      /** cm. */
      readonly radius: number;
      /** mm. */
      readonly gap: number;
      readonly slab: Slab;
      readonly joined: boolean;
      /** How strongly charge is shown on the plates, 0 to 1. */
      readonly charged: number;
    }
  | { readonly kind: "charging" };
/** What the meters show at a moment, and which way the two-way switch lies. */
export interface CapacitorMoment {
  readonly supply: string;
  readonly volts: string;
  readonly amps: string;
  readonly way: Way | "off";
}

export interface CapacitorFigureProps {
  readonly setup: CapacitorSetup;
  /** Calls back now, and at each moment of a run, until what it returns is called. */
  readonly hear: (draw: () => void) => () => void;
  readonly moment: () => CapacitorMoment;
  readonly labels: boolean;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** The gap the right-hand plate is dragged to, mm. */
  readonly onGap: (gap: number) => void;
  /** The switch pressed. */
  readonly onSwitch: () => void;
}

type Spot = readonly [u: number, x: number, z: number];
const P: Projection = ART.P;
const f1 = (v: number) => Math.round(v * 10) / 10;
const at = ([u, x, z]: Spot): Flat => iso([x, -u, z], P);
const pair = (p: Flat) => p.map(f1).join(" ");
const slide = (u: number, z: number) => translateAlong(P, [0, -u, z]);
const E = ART.ends;

/** A wire that rises between its two ends and hangs over what is under it. */
const wire = (from: Spot, to: Spot, lift: number) => {
  const [a, b] = [at(from), at(to)];
  return `M${pair(a)}C${pair([a[0] + (b[0] - a[0]) * 0.15, a[1] - lift])} ${pair([b[0] - (b[0] - a[0]) * 0.15, b[1] - lift])} ${pair(b)}`;
};
function Wire({ d, red }: { d: string; red?: boolean }) {
  return (
    <>
      <path className="cp-wire" data-red={red ? "" : undefined} d={d} />
      <path className="cp-shine" d={d} />
    </>
  );
}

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
const closed = (points: readonly Flat[]) => `M${points.map(pair).join("L")}Z`;
/** How far the plates' lowest edge is over the bench, mm. */
const LOW = ART.rail + 20;
const ring = (u: number, r: number): Flat[] =>
  Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * 2 * Math.PI;
    return at([u, r * Math.cos(a), LOW + r + r * Math.sin(a)]);
  });
/** A round plate or slab standing across the rail from u0 to u1: its rim, then the face toward us. */
function Disc({ u0, u1, r, kind }: { u0: number; u1: number; r: number; kind: string }) {
  const face = ring(u0, r);
  return (
    <g className="cp-disc" data-disc={kind}>
      <path data-rim="" d={closed(hull([...face, ...ring(u1, r)]))} />
      <path data-face="" d={closed(face)} />
    </g>
  );
}
const THICK = 3;
const never = () => () => {};

export function CapacitorFigure(props: CapacitorFigureProps) {
  const { setup: s, hear, moment, labels, pick, letters } = props;
  const host = useRef<HTMLDivElement>(null);
  const held = useRef<number | null>(null);
  // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline once.
  const drawn = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

  useEffect(
    () =>
      hear(() => {
        const now = moment();
        const el = host.current;
        if (!el) return;
        for (const key of ["supply", "volts", "amps"] as const) {
          const text = el.querySelector(`[data-digits="${key}"]`);
          if (text && text.textContent !== now[key]) text.textContent = now[key];
        }
        for (const g of el.querySelectorAll<SVGGElement>("[data-way]"))
          g.style.display = g.dataset.way === now.way ? "" : "none";
      }),
    [hear, moment, drawn, s.kind],
  );

  /** A press on the screen, in the drawing's own units. */
  const place = (e: PointerEvent): Flat => {
    const box = host.current!.getBoundingClientRect();
    return [
      ((e.clientX - box.left) * ART.width) / box.width,
      ((e.clientY - box.top) * ART.height) / box.height,
    ];
  };
  const perMm = at([1, 0, 0])[0] - at([0, 0, 0])[0];
  const [left, right] = s.kind === "plates" ? [ART.fixed, ART.fixed + s.gap] : [0, 0];
  const r = s.kind === "plates" ? s.radius * 10 : 0;
  const onRight = (e: PointerEvent) => {
    if (s.kind !== "plates") return false;
    const [x, y] = place(e);
    const [cx, cy] = at([right + THICK, 0, LOW + r]);
    const top = at([right, 0, LOW + 2 * r])[1];
    return x > at([left, 0, 0])[0] && x < cx + r * 0.75 && Math.abs(y - cy) < cy - top + 14;
  };
  const onSwitch = (e: PointerEvent) => {
    const [x, y] = place(e);
    const [sx, sy] = at((s.kind === "plates" ? ART.spots.switch : ART.spots.change) as Spot);
    return Math.abs(x - sx) < 62 && Math.abs(y - sy) < 34;
  };

  const kind = (name: string) => (pick && pick !== name ? "" : undefined);
  const tags = !labels
    ? []
    : Object.entries(letters).flatMap(([group, letter]) => {
        const spot: Spot | undefined =
          group === "plates"
            ? s.kind === "plates"
              ? [left, 0, LOW + 2 * r]
              : undefined
            : group === "switch" && s.kind === "charging"
              ? (ART.spots.change as Spot)
              : (ART.spots[group as keyof typeof ART.spots] as Spot | undefined);
        if (!spot) return [];
        const [x, y] = at(spot);
        return [{ group, letter, x: f1(x), y: f1(y - 20) }];
      });
  const meter = E.meter as readonly Spot[];
  const supply = E.supply as readonly Spot[];
  return (
    <div
      ref={host}
      className="iso-stage cp-stage"
      data-pick={pick ?? undefined}
      style={
        {
          aspectRatio: `${ART.width} / ${ART.height}`,
          "--iso-ar": ART.width / ART.height,
        } as CSSProperties
      }
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        if (onSwitch(e)) return props.onSwitch();
        if (s.kind !== "plates" || !onRight(e)) return;
        held.current = s.gap - place(e)[0] / perMm;
        e.currentTarget.setPointerCapture(e.pointerId);
        e.stopPropagation();
      }}
      onPointerMove={(e) => {
        if (held.current === null) {
          e.currentTarget.style.cursor = onSwitch(e) ? "pointer" : onRight(e) ? "ew-resize" : "";
          return;
        }
        props.onGap(held.current + place(e)[0] / perMm);
      }}
      onPointerUp={() => (held.current = null)}
      onPointerCancel={() => (held.current = null)}
    >
      {drawn && (
        <svg
          className="iso-svg cp-svg"
          viewBox={`0 0 ${ART.width} ${ART.height}`}
          role="img"
          aria-label={props.label}
        >
          <g key={s.kind} dangerouslySetInnerHTML={{ __html: ART.benches[s.kind] }} />
          {s.kind === "plates" ? (
            <>
              <Wire d={wire(supply[1]!, [right + THICK + 2, -10, LOW + 6], 70)} />
              <g className="cp-part" data-kind="plates">
                <g transform={slide(right + THICK + 6, ART.rail)}>
                  <g dangerouslySetInnerHTML={{ __html: ART.foot }} />
                </g>
                <Disc u0={right} u1={right + THICK} r={r} kind="metal" />
                <path
                  className="cp-tint"
                  data-sign="minus"
                  d={closed(ring(right, r))}
                  style={{ opacity: 0.55 * s.charged }}
                />
              </g>
              {s.slab !== "air" && (
                <g className="cp-part" data-kind="slab">
                  <Disc u0={left} u1={right} r={r} kind={s.slab} />
                </g>
              )}
              <g className="cp-part" data-kind="plates">
                <g transform={slide(left - THICK - 6, ART.rail)}>
                  <g dangerouslySetInnerHTML={{ __html: ART.foot }} />
                </g>
                <Disc u0={left - THICK} u1={left} r={r} kind="metal" />
                <path
                  className="cp-tint"
                  data-sign="plus"
                  d={closed(ring(left - THICK, r))}
                  style={{ opacity: 0.55 * s.charged }}
                />
              </g>
              <g dangerouslySetInnerHTML={{ __html: ART.switches[s.joined ? "closed" : "open"] }} />
              <Wire d={wire(supply[0]!, E.switch[0] as Spot, 26)} red />
              <Wire d={wire(E.switch[1] as Spot, [left - THICK - 2, 14, LOW + 8], 26)} red />
              <Wire d={wire(meter[1]!, [right + THICK, r * 0.72, LOW + r * 0.3], 46)} />
              <Wire d={wire(meter[0]!, [left, r * 0.94, LOW + r * 0.66], 60)} red />
            </>
          ) : (
            <>
              {(["charge", "empty", "off"] as const).map((way) => (
                <g
                  key={way}
                  data-way={way}
                  style={{ display: way === "off" ? "" : "none" }}
                  dangerouslySetInnerHTML={{ __html: ART.change[way] }}
                />
              ))}
              <Wire d={wire(supply[0]!, E.change[0] as Spot, 22)} red />
              <Wire d={wire(E.pole as Spot, E.resistor[0] as Spot, 20)} red />
              <Wire d={wire(E.resistor[1] as Spot, E.amps[0] as Spot, 26)} red />
              <Wire d={wire(E.amps[1] as Spot, E.can[0] as Spot, 34)} red />
              <Wire d={wire(supply[1]!, E.can[1] as Spot, -96)} />
              <Wire d={wire(E.change[1] as Spot, E.can[1] as Spot, -52)} />
              <Wire d={wire(E.can[0] as Spot, meter[0]!, 30)} red />
              <Wire d={wire(E.can[1] as Spot, meter[1]!, 26)} />
            </>
          )}
          {tags.map((tag) => (
            <g key={tag.group} aria-hidden data-dim={kind(tag.group)}>
              <rect className="cp-letter-box" x={tag.x - 9} y={tag.y - 9} width="18" height="18" />
              <text className="cp-letter" x={tag.x} y={tag.y + 4.5}>
                {tag.letter}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
