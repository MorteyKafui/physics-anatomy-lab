"use client";

/**
 * What cannot be seen. For the plates: the two of them from the side, with the charge on each and the
 * field between, and the slab's own charges turned to face it. For the charging: the circuit as it would
 * be drawn, with the charge going round, and gathering on the capacitor.
 */
import { useEffect, useRef, type ReactNode } from "react";

import type { Slab, Way } from "./live";

export interface PlatesInsideProps {
  readonly title: string;
  readonly reads: string;
  readonly label: string;
  /** cm and mm. */
  readonly radius: number;
  readonly gap: number;
  readonly slab: Slab;
  /** Pairs of marks to draw, and lines of the field. */
  readonly marks: number;
  readonly lines: boolean;
}
const f1 = (v: number) => Math.round(v * 10) / 10;

/**
 * A line of the field past the edge of two plates `gap` apart, from Maxwell's own map of it: `out` says
 * how far past, 0 for the last straight one. x is across the gap and y is outward from the edge.
 */
function bulge(gap: number, out: number): readonly (readonly [number, number])[] {
  const k = gap / (2 * Math.PI);
  return Array.from({ length: 33 }, (_, i) => {
    const turn = Math.PI * (i / 16 - 1);
    const e = Math.exp(out);
    return [k * (turn + e * Math.sin(turn)), k * (1 + out + e * Math.cos(turn))] as const;
  });
}

export function PlatesInside(p: PlatesInsideProps) {
  // Neither to one scale: a gap of 2 mm between plates 20 cm across could not be seen.
  const half = p.radius * 11;
  const gap = 44 + p.gap * 2.6;
  const [l, r] = [-gap / 2, gap / 2];
  const ys = Array.from({ length: p.marks }, (_, i) => half * ((2 * (i + 0.5)) / p.marks - 1));
  const edges = [-0.6, 0.2, 0.7];
  const cells = 7;
  return (
    <div className="cp-in">
      <span className="cp-in-title">
        {p.title}
        <span className="cp-in-reads">{p.reads}</span>
      </span>
      <svg viewBox="-190 -185 380 370" role="img" aria-label={p.label}>
        {p.slab !== "air" && (
          <rect
            className="cp-slab"
            data-slab={p.slab}
            x={l}
            y={-half}
            width={gap}
            height={2 * half}
          />
        )}
        {p.lines &&
          ys.map((y) => (
            <g key={y}>
              <path className="cp-line" d={`M${f1(l)} ${f1(y)}H${f1(r)}`} />
              <path className="cp-head" d={`M4 ${f1(y)}l-6 -3v6z`} />
            </g>
          ))}
        {p.lines &&
          p.marks > 0 &&
          [1, -1].flatMap((side) =>
            edges.map((out) => (
              <path
                key={`${side} ${out}`}
                className="cp-line"
                data-edge=""
                d={`M${bulge(gap, out)
                  .map(([x, y]) => `${f1(x)} ${f1(side * (half + y))}`)
                  .join("L")}`}
              />
            )),
          )}
        {p.slab !== "air" &&
          p.marks > 0 &&
          ys
            .filter((_, i) => i % Math.max(1, Math.ceil(p.marks / cells)) === 0)
            .flatMap((y) =>
              [-0.28, 0.28].map((f) => (
                <g key={`${y} ${f}`} transform={`translate(${f1(f * gap)} ${f1(y)})`}>
                  <ellipse className="cp-atom" rx="11" ry="6" />
                  <path className="cp-mark" d="M-8 0h5" />
                  <path className="cp-mark" data-plus="" d="M3 0h5M5.5 -2.5v5" />
                </g>
              )),
            )}
        {[l - 9, r].map((x) => (
          <rect key={x} className="cp-metal" x={f1(x)} y={-half} width="9" height={2 * half} />
        ))}
        {ys.map((y) => (
          <g key={y}>
            <path
              className="cp-mark"
              data-plus=""
              d={`M${f1(l - 20)} ${f1(y)}h7M${f1(l - 16.5)} ${f1(y - 3.5)}v7`}
            />
            <path className="cp-mark" d={`M${f1(r + 13)} ${f1(y)}h7`} />
          </g>
        ))}
      </svg>
    </div>
  );
}

/** One moment of the charging. */
export interface ChargingMoment {
  /** The share of the most it can hold that is on it, 0 to 1. */
  readonly full: number;
  /** Charge that has gone past since the start, in the same share. */
  readonly gone: number;
  readonly way: Way | "off";
  readonly capacitor: string;
  readonly resistor: string;
  readonly current: string;
}
export interface ChargingInsideProps {
  readonly title: string;
  readonly label: string;
  readonly hear: (draw: () => void) => () => void;
  readonly moment: () => ChargingMoment;
  readonly battery: string;
  readonly resistance: string;
  readonly capacitance: string;
  /** Moving charge is shown. */
  readonly charge: boolean;
}

/** The way round while it charges, from the battery's plus to the capacitor and back; and as it empties. */
const ROUTES = {
  charge: ["M60 170V60H350V168", "M350 192V300H60V190"],
  empty: ["M350 168V60H170V300H350V192"],
} as const;
const MARKS = 8;

export function ChargingInside(p: ChargingInsideProps) {
  const svg = useRef<SVGSVGElement>(null);
  const { hear, moment } = p;
  useEffect(
    () =>
      hear(() => {
        const now = moment();
        const el = svg.current;
        if (!el) return;
        const set = (name: string, text: string) => {
          const t = el.querySelector(`[data-now="${name}"]`);
          if (t && t.textContent !== text) t.textContent = text;
        };
        set("capacitor", now.capacitor);
        set("resistor", now.resistor);
        set("current", now.current);
        const shown = Math.round(now.full * MARKS);
        for (const m of el.querySelectorAll<SVGGElement>("[data-mark]"))
          m.style.display = Number(m.dataset.mark) < shown ? "" : "none";
        for (const g of el.querySelectorAll<SVGElement>("[data-way]"))
          g.style.display = g.dataset.way === now.way ? "" : "none";
        for (const q of el.querySelectorAll<SVGPathElement>(".cp-charge")) {
          // The dots go as far as the charge has gone, round the way it is going.
          q.style.strokeDashoffset = f1(-now.gone * 420).toString();
        }
      }),
    [hear, moment, p.charge],
  );
  const dots = (way: Way): ReactNode =>
    p.charge && (
      <g data-way={way} style={{ display: "none" }}>
        {ROUTES[way].map((d) => (
          <path key={d} className="cp-charge" d={d} />
        ))}
      </g>
    );
  return (
    <div className="cp-in">
      <span className="cp-in-title">{p.title}</span>
      <svg ref={svg} viewBox="-16 20 436 330" role="img" aria-label={p.label}>
        <path className="cp-path" d="M60 170V60H122M170 60H222M286 60H350V168M350 192V300H60V190" />
        <path className="cp-path" d="M170 112V300" />
        {dots("charge")}
        {dots("empty")}
        <path className="cp-path" d="M42 170H78" />
        <path className="cp-path" data-thick="" d="M50 190H70" />
        <text x="30" y="185" textAnchor="end">
          {p.battery}
        </text>
        {(
          [
            ["charge", "M170 60L124 60"],
            ["empty", "M170 60V108"],
            ["off", "M170 60L136 94"],
          ] as const
        ).map(([way, d]) => (
          <path
            key={way}
            className="cp-path"
            data-lever=""
            data-way={way}
            style={{ display: way === "off" ? "" : "none" }}
            d={d}
          />
        ))}
        {[
          [122, 60],
          [170, 60],
          [170, 110],
        ].map(([x, y]) => (
          <circle key={`${x} ${y}`} className="cp-shape" cx={x} cy={y} r="4" />
        ))}
        <rect className="cp-shape" x="222" y="50" width="64" height="20" />
        <text x="254" y="42">
          {p.resistance}
        </text>
        <text className="cp-now" x="254" y="92" data-now="resistor" />
        <text className="cp-now" x="342" y="118" textAnchor="end" data-now="current" />
        <path className="cp-path" data-plate="" d="M318 168H382M318 192H382" />
        {Array.from({ length: MARKS }, (_, i) => {
          const x = 322 + (i * 56) / (MARKS - 1);
          return (
            <g key={i} data-mark={i} style={{ display: "none" }}>
              <path className="cp-mark" data-plus="" d={`M${f1(x - 3)} 158h6M${f1(x)} 155v6`} />
              <path className="cp-mark" d={`M${f1(x - 3)} 202h6`} />
            </g>
          );
        })}
        <text x="304" y="178" textAnchor="end">
          {p.capacitance}
        </text>
        <text className="cp-now" x="304" y="200" textAnchor="end" data-now="capacitor" />
      </svg>
    </div>
  );
}
