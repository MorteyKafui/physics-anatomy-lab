"use client";

/**
 * What cannot be seen: a few of the molecules, magnified. In ice each keeps its place and shakes. In
 * water they still touch but slide past one another. In steam they fly free. While it melts or boils
 * the heat goes into parting them, not into making them faster.
 */
import { useEffect, useRef } from "react";

export interface IceInsideMoment {
  /** Shares of the water that have melted, and that have boiled. */
  readonly melted: number;
  readonly boiled: number;
  /** °C, for how fast they move. */
  readonly temperature: number;
  readonly phase: number;
  readonly reads: string;
}
export interface IceInsideProps {
  readonly shown: boolean;
  readonly hear: (draw: () => void) => () => void;
  readonly moment: () => IceInsideMoment;
  readonly words: {
    readonly title: string;
    readonly ice: string;
    readonly water: string;
    readonly steam: string;
  };
  readonly label: string;
}
const [ACROSS, DOWN] = [8, 6];
const COUNT = ACROSS * DOWN;
const STEP = 15;
const [WIDE, HIGH] = [200, 190];
const f1 = (v: number) => Math.round(v * 10) / 10;
/** A steady number from 0 to 1 for a molecule. */
const chance = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** To and fro between 0 and 1, as something that bounces off two walls. */
const bounce = (v: number) => 1 - Math.abs((((v % 2) + 2) % 2) - 1);
/** Ice melts from the outside in, and water boils from the top. */
const MELTS = Array.from({ length: COUNT }, (_, i) => i)
  .sort((a, b) => {
    const edge = (i: number) =>
      Math.min(
        i % ACROSS,
        ACROSS - 1 - (i % ACROSS),
        Math.floor(i / ACROSS),
        DOWN - 1 - Math.floor(i / ACROSS),
      ) +
      chance(i, 1) * 0.9;
    return edge(a) - edge(b);
  })
  .reduce<number[]>((order, i, n) => ((order[i] = (n + 0.5) / COUNT), order), []);

export function IceInside({ shown, hear, moment, words, label }: IceInsideProps) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      hear(() => {
        const el = host.current;
        if (!el) return;
        const now = moment();
        // Speeds go as the square root of the temperature above absolute zero.
        const fast = Math.sqrt((now.temperature + 273) / 273);
        const t = now.phase * fast;
        const left = COUNT * (1 - now.boiled);
        el.querySelectorAll<SVGElement>("[data-molecule]").forEach((g, i) => {
          const melted = MELTS[i]! < now.melted;
          const boiled = 1 - MELTS[i]! < now.boiled;
          const kind = boiled ? "steam" : melted ? "water" : "ice";
          const [a, b, c] = [chance(i, 2), chance(i, 3), chance(i, 4)];
          let [x, y, turn] = [0, 0, 0];
          if (kind === "ice") {
            const shake = 1 + 0.6 * (fast - 0.95) * 10;
            x =
              WIDE / 2 +
              ((i % ACROSS) - (ACROSS - 1) / 2) * STEP +
              shake * Math.sin(t * 9 + a * 6.3);
            y = HIGH - 12 - Math.floor(i / ACROSS) * STEP + shake * Math.cos(t * 8 + b * 6.3);
            turn = (i % 2) * 60 + 6 * Math.sin(t * 8 + c * 6.3);
          } else if (kind === "water") {
            // They lie as deep as there is water, and wander among each other.
            const deep = Math.max(9, (left / COUNT) * 74);
            const lane = (a + 0.045 * t * (b > 0.5 ? 1 : -1)) % 1;
            x = 10 + (WIDE - 20) * bounce(lane * 2 + a) + 3 * Math.sin(t * 5 + b * 6.3);
            y =
              HIGH -
              9 -
              deep * bounce(c * 2 + t * 0.09 * (0.5 + a)) +
              2 * Math.cos(t * 6 + c * 6.3);
            turn = 360 * (b + 0.12 * t);
          } else {
            x = 8 + (WIDE - 16) * bounce(a * 2 + t * (0.25 + 0.2 * b));
            y = 8 + (HIGH - 16) * bounce(b * 2 + t * (0.3 + 0.2 * c));
            turn = 360 * (c + 0.5 * t);
          }
          g.setAttribute("transform", `translate(${f1(x)} ${f1(y)}) rotate(${Math.round(turn)})`);
          if (g.dataset.kind !== kind) g.dataset.kind = kind;
        });
        const reads = el.querySelector("[data-reads]");
        if (reads && reads.textContent !== now.reads) reads.textContent = now.reads;
      }),
    [hear, moment, shown],
  );
  return (
    <div className="is-in" ref={host}>
      <span className="is-in-title">
        {words.title}
        <span className="is-in-reads" data-reads="" />
      </span>
      <svg viewBox={`-6 -6 ${WIDE + 12} ${HIGH + 12}`} role="img" aria-label={label}>
        <rect className="is-box" width={WIDE} height={HIGH} />
        {shown &&
          Array.from({ length: COUNT }, (_, i) => (
            <g key={i} className="is-molecule" data-molecule={i} data-kind="ice">
              <circle cx="-3.6" cy="2.6" r="2.6" />
              <circle cx="3.6" cy="2.6" r="2.6" />
              <circle data-big="" r="4.4" />
            </g>
          ))}
      </svg>
      <ul className="is-key">
        <li data-kind="ice">{words.ice}</li>
        <li data-kind="water">{words.water}</li>
        <li data-kind="steam">{words.steam}</li>
      </ul>
    </div>
  );
}
