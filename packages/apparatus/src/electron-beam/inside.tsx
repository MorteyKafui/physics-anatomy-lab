"use client";

/**
 * What cannot be seen: the screen from the front, with the electrons one behind another, the electric
 * field from plate to plate, the magnetic field through the page, and the push of each on an electron.
 */
import { useEffect, useRef } from "react";

import { SCREEN } from "./live";

export interface BeamInsideProps {
  /** Places along the beam at even steps of time, mm. */
  readonly path: readonly (readonly [x: number, y: number])[];
  /** −1 to 1 of the strongest there is: up with more than 0, and into the page. */
  readonly electric: number;
  readonly magnetic: number;
  readonly fields: boolean;
  readonly paused: boolean;
  readonly still: boolean;
  readonly reads: string;
  readonly words: {
    readonly title: string;
    readonly electric: string;
    readonly magnetic: string;
    readonly square: string;
  };
  readonly label: string;
}
const f1 = (v: number) => Math.round(v * 10) / 10;
const { long: LONG, half: HALF } = SCREEN;
const ELECTRONS = 9;
/** Seconds on the screen from the gun to the far end. */
const CROSS = 3;
const arrow = (x: number, y: number, dx: number, dy: number) => {
  const long = Math.hypot(dx, dy);
  if (long < 1) return "";
  const [ux, uy] = [dx / long, dy / long];
  const head = Math.min(3.6, long * 0.6);
  const at = (along: number, side: number) =>
    `${f1(x + ux * along - uy * side)} ${f1(y + uy * along + ux * side)}`;
  return `M${at(0, 0.55)}L${at(long - head, 0.55)}L${at(long - head, 1.8)}L${at(long, 0)}L${at(long - head, -1.8)}L${at(long - head, -0.55)}L${at(0, -0.55)}Z`;
};

export function BeamInside(p: BeamInsideProps) {
  const host = useRef<SVGSVGElement>(null);
  const time = useRef(0.6);
  const { path, paused, still } = p;
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const paint = () => {
      const whole = path.length - 1;
      el.querySelectorAll<SVGElement>("[data-electron]").forEach((c, i) => {
        const at = ((time.current / CROSS + i / ELECTRONS) % 1) * whole;
        const n = Math.min(whole - 1, Math.floor(at));
        const [[x0, y0], [x1, y1]] = [path[n]!, path[n + 1]!];
        const share = at - n;
        c.setAttribute("cx", String(f1(x0 + (x1 - x0) * share)));
        c.setAttribute("cy", String(f1(-(y0 + (y1 - y0) * share))));
      });
    };
    paint();
    if (paused || still) return;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (last) time.current += Math.min(0.05, (now - last) / 1000);
      last = now;
      paint();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [path, paused, still]);
  // The pushes are drawn on an electron some way in: the magnetic one square to the way it goes.
  const n = Math.max(1, Math.floor((path.length - 1) * 0.45));
  const [[ax, ay], [bx, by]] = [path[n - 1]!, path[n]!];
  const go = Math.hypot(bx - ax, by - ay) || 1;
  const [vx, vy] = [(bx - ax) / go, (by - ay) / go];
  const [e, m] = [p.electric * 24, p.magnetic * 24];
  const lines = Array.from({ length: 10 }, (_, i) => 5 + i * 10);
  const strong = Math.abs(p.electric);
  return (
    <div className="eb-in">
      <span className="eb-in-title">
        {p.words.title}
        <span className="eb-in-reads">{p.reads}</span>
      </span>
      <svg ref={host} viewBox="-10 -39 120 78" role="img" aria-label={p.label}>
        <rect className="eb-sheet" x="0" y={-HALF} width={LONG} height={2 * HALF} />
        <path
          className="eb-grid"
          d={[
            ...Array.from({ length: 9 }, (_, i) => `M${(i + 1) * 10} ${-HALF}V${HALF}`),
            ...[-20, -10, 0, 10, 20].map((y) => `M0 ${y}H${LONG}`),
          ].join("")}
        />
        {p.fields && strong > 0 && (
          <path
            className="eb-lines"
            style={{ opacity: 0.3 + 0.7 * strong }}
            // From the plate that is more to the one that is less.
            d={lines
              .map((x) => {
                const tip = p.electric > 0 ? 3 : -3;
                return `M${x} ${-HALF}V${HALF}M${x - 1.4} ${-tip * 0.5}L${x} ${tip * 0.5}L${x + 1.4} ${-tip * 0.5}`;
              })
              .join("")}
          />
        )}
        {p.fields && p.magnetic !== 0 && (
          <g className="eb-through" style={{ opacity: 0.35 + 0.65 * Math.abs(p.magnetic) }}>
            {[-18, 0, 18].flatMap((y) =>
              lines.map((x) => {
                const at = `translate(${x} ${y === 0 ? 4 : y})`;
                return p.magnetic > 0 ? (
                  <path
                    key={`${x} ${y}`}
                    transform={at}
                    d="M-1.500 -1.500L1.500 1.500M-1.500 1.500L1.500 -1.500"
                  />
                ) : (
                  <circle key={`${x} ${y}`} transform={at} r="0.9" data-out="" />
                );
              }),
            )}
          </g>
        )}
        <rect className="eb-plate-in" x="0" y={-HALF - 4} width={LONG} height="4" />
        <rect className="eb-plate-in" x="0" y={HALF} width={LONG} height="4" />
        {strong > 0 &&
          [-1, 1].map((side) => (
            <text
              key={side}
              className="eb-sign"
              x={LONG / 2}
              y={side * (HALF + 8) + (side > 0 ? 3.2 : 0.6)}
              data-more={side * p.electric < 0 ? "" : undefined}
            >
              {side * p.electric < 0 ? "+  +  +  +  +" : "−  −  −  −  −"}
            </text>
          ))}
        <path
          className="eb-beam"
          data-beam=""
          d={`M-10 0L${path.map(([x, y]) => `${f1(x)} ${f1(-y)}`).join("L")}`}
        />
        {Array.from({ length: ELECTRONS }, (_, i) => (
          <circle key={i} className="eb-electron" data-electron={i} r="1.500" />
        ))}
        <path className="eb-force" data-force="electric" d={arrow(bx - 0.8, -by, 0, -e)} />
        {/* Turned a right angle from the way it goes: to its right with the field into the page. */}
        <path className="eb-force" data-force="magnetic" d={arrow(bx + 0.8, -by, vy * m, vx * m)} />
      </svg>
      <ul className="eb-key">
        <li data-force="electric">{p.words.electric}</li>
        <li data-force="magnetic">{p.words.magnetic}</li>
        <li data-note="">{p.words.square}</li>
      </ul>
    </div>
  );
}
