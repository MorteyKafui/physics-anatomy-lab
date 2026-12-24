"use client";

/**
 * The forces along the thread, from the side: on the trolley, and on the hanging mass beside it, all to
 * one scale. The thread pulls both by the same amount, and by less than the hanging weight while they
 * gather speed. Once the mass has landed only what rubs is left.
 */
import type { PulledForces } from "@pa/physics";
import { useEffect, useRef, useState } from "react";

import { Arrow, type Pt } from "./inside";

/** While the thread pulls it along; after the mass has landed; and when nothing moves. */
export type PulledWay = "pulled" | "coasts" | "still" | "stopped";
export interface PulledInsideProps {
  readonly forces: PulledForces;
  /** What it is doing at a moment: null is before it is let go. */
  readonly wayAt: (time: number | null) => PulledWay;
  readonly time: () => number | null;
  readonly hear: (draw: () => void) => () => void;
  readonly words: {
    readonly title: string;
    readonly way: Readonly<Record<PulledWay, string>>;
    readonly tension: string;
    readonly friction: string;
    readonly weight: string;
    readonly held: string;
    readonly landed: string;
    readonly newtons: (n: string) => string;
  };
}

const n = (v: number) => v.toFixed(Math.abs(v) < 0.1 ? 3 : 2);

export function PulledInside({ forces: f, wayAt, time, hear, words }: PulledInsideProps) {
  const box = useRef<HTMLDivElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const [way, setWay] = useState(() => wayAt(null));
  useEffect(() => hear(() => setWay(wayAt(time()))), [hear, wayAt, time]);

  const slim = w < 380;
  const pad = slim ? 12 : 22;
  const base = h - 64; // the tray of tools lies over the foot of the view
  const long = Math.max(34, Math.min((base - 90) * 0.34, w * 0.24));
  const px = long / f.weight;
  const pulls = way === "pulled" || way === "still";
  // It rubs as hard after the mass has landed as before: the track holds up the same trolley.
  const rubs = way === "stopped" ? 0 : f.friction;
  const cart: Pt = [w * 0.33, 62 + (base - 62) * 0.42];
  const mass: Pt = [w * 0.8, cart[1]];
  const [half, deck, wheel] = [long * 0.42, long * 0.16, long * 0.12];
  const name = (
    [x, y]: Pt,
    text: string,
    value: number,
    key: string,
    anchor: "start" | "middle" | "end" = "middle",
  ) => (
    <text x={x} y={y} textAnchor={anchor} className="tr-force-name" data-force={key}>
      <tspan x={x}>{text}</tspan>
      <tspan x={x} dy="1.2em" className="tr-force-value">
        {words.newtons(n(value))}
      </tspan>
    </text>
  );
  const ground = cart[1] + deck + wheel * 2;
  return (
    <div ref={box} className="tr-in">
      {w > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} aria-hidden data-way={way}>
          <text className="tr-in-title" x={pad} y={24}>
            {words.title}
          </text>
          <text x={pad} y={43}>
            {words.way[way]}
          </text>
          <path className="tr-in-ramp" d={`M${pad} ${ground}H${w * 0.6}`} />
          <rect
            className="tr-in-body"
            x={cart[0] - half}
            y={cart[1] - deck}
            width={half * 2}
            height={deck * 2}
          />
          {[-0.62, 0.62].map((k) => (
            <circle
              key={k}
              className="tr-in-wheel"
              cx={cart[0] + half * k}
              cy={cart[1] + deck + wheel}
              r={wheel}
            />
          ))}
          <rect
            className="tr-in-load"
            x={mass[0] - long * 0.2}
            y={mass[1] - long * 0.14}
            width={long * 0.4}
            height={long * 0.28}
          />
          {pulls && (
            <>
              <Arrow
                name="tension"
                from={[cart[0] + half, cart[1]]}
                to={[cart[0] + half + f.tension * px, cart[1]]}
              />
              <Arrow
                name="tension"
                from={[mass[0], mass[1] - long * 0.14]}
                to={[mass[0], mass[1] - long * 0.14 - f.tension * px]}
              />
              <Arrow
                name="weight"
                from={[mass[0], mass[1] + long * 0.14]}
                to={[mass[0], mass[1] + long * 0.14 + f.weight * px]}
              />
              {name(
                [cart[0] - half, cart[1] - deck - 24],
                words.tension,
                f.tension,
                "tension",
                "start",
              )}
              {name([mass[0], mass[1] + long * 1.14 + 18], words.weight, f.weight, "weight")}
            </>
          )}
          <Arrow
            name="friction"
            from={[cart[0] - half, ground - 3]}
            to={[cart[0] - half - rubs * px, ground - 3]}
          />
          {name([cart[0] - half * 0.4, ground + 20], words.friction, rubs, "friction")}
          <text x={pad} y={base - 8}>
            {pulls ? words.held : words.landed}
          </text>
        </svg>
      )}
    </div>
  );
}
