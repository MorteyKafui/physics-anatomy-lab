"use client";

/**
 * Every force on the trolley, from the side (ADR 0061's second half of the stage), opened by its tool.
 * All the arrows are drawn to one scale, set by the weight, and turn with the ramp. They change as it
 * goes up, stops, or comes down, because friction always acts against the motion.
 */
import type { TrolleyForces, TrolleyRun, TrolleyWay } from "@pa/physics";
import { useEffect, useRef, useState } from "react";

import type { TrolleySurface } from "./live";

export interface TrolleyInsideWords {
  readonly title: string;
  readonly way: Readonly<Record<TrolleyWay, string>>;
  readonly weight: string;
  readonly along: string;
  readonly into: string;
  /** The same two where there is little room. */
  readonly alongShort: string;
  readonly intoShort: string;
  readonly normal: string;
  readonly friction: string;
  readonly resultant: string;
  readonly none: string;
  readonly newtons: (n: string) => string;
}
export interface TrolleyInsideProps {
  readonly run: TrolleyRun;
  /** Whether it is pushed up the ramp as it is let go. */
  readonly pushed: boolean;
  readonly forces: (way: TrolleyWay) => TrolleyForces;
  /** Radians. */
  readonly slope: number;
  readonly slabs: number;
  readonly surface: TrolleySurface;
  readonly time: () => number | null;
  readonly hear: (draw: () => void) => () => void;
  readonly words: TrolleyInsideWords;
}

/** Which way it is going at a moment; while it is held, which way it will go. */
export function wayAt(run: TrolleyRun, pushed: boolean, time: number | null): TrolleyWay {
  if (time === null) return pushed ? "up" : run.how === "stopped" ? "still" : "down";
  if (run.how === "stopped" && time >= run.ends) return "still";
  // At a stop it is as it was just before it got there.
  const now = run.at(Math.min(time, run.ends * (1 - 1e-9)));
  return now.v < 0 ? "up" : "down";
}

export type Pt = readonly [number, number];
const f = (v: number) => v.toFixed(1);

export function Arrow({ from, to, name }: { from: Pt; to: Pt; name: string }) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  // Shorter than its own head it would only be a mark.
  if (long < 5) return null;
  const [ux, uy] = [dx / long, dy / long];
  const head = Math.min(9, long * 0.6);
  const neck: Pt = [to[0] - ux * head, to[1] - uy * head];
  return (
    <g className="tr-force" data-force={name}>
      <path d={`M${f(from[0])} ${f(from[1])}L${f(neck[0])} ${f(neck[1])}`} />
      <path
        className="tr-force-head"
        d={`M${f(to[0])} ${f(to[1])}L${f(neck[0] - uy * 4.5)} ${f(neck[1] + ux * 4.5)}L${f(neck[0] + uy * 4.5)} ${f(neck[1] - ux * 4.5)}z`}
      />
    </g>
  );
}

export function TrolleyInside(props: TrolleyInsideProps) {
  const { run, pushed, slope, slabs, surface, time, hear, words } = props;
  const box = useRef<HTMLDivElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  // It only changes as the trolley turns or stops, so a frame that changes nothing draws nothing.
  const [way, setWay] = useState(() => wayAt(run, pushed, null));
  useEffect(() => hear(() => setWay(wayAt(run, pushed, time()))), [hear, run, pushed, time]);

  const n = props.forces(way);
  const slim = w < 380;
  const base = h - 64; // the tray of tools lies over the foot of the view
  const long = Math.max(40, Math.min((base - 60) * 0.36, w * 0.36));
  const px = long / n.weight;
  const [c, s] = [Math.cos(slope), Math.sin(slope)];
  // Down the ramp, which falls to the right, and square out of it. y is down the page.
  const [down, out]: [Pt, Pt] = [
    [c, s],
    [s, -c],
  ];
  const middle: Pt = [w * (slim ? 0.47 : 0.5), 48 + (base - 48) * 0.47];
  const go = (from: Pt, a: number, b: number): Pt => [
    from[0] + down[0] * a + out[0] * b,
    from[1] + down[1] * a + out[1] * b,
  ];
  const [half, deck, wheel] = [long * 0.42, long * 0.15, long * 0.12];
  const ground = -(deck + wheel);
  const at = (a: number, b: number) => go(middle, a, b);
  const quad = (a0: number, a1: number, b0: number, b1: number) =>
    `M${[at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)].map((p) => p.map(f).join(" ")).join("L")}Z`;
  const up = n.friction < 0;
  // Friction at the edge it drags at: behind the trolley, whichever way that is.
  const drag = at(up ? -half : half, ground);
  const tips = {
    weight: [middle[0], middle[1] + long] as Pt,
    into: at(0, -n.into * px),
    along: at(n.along * px, 0),
    normal: go(at(-half * 0.45, ground), 0, n.normal * px),
    friction: go(drag, n.friction * px, 0),
  };
  const over = at(half * 0.1, deck + slabs * long * 0.07 + long * 0.2);
  // Its name goes after the arrow, or over it where the view ends too soon.
  const tip = over[0] + Math.max(0, n.resultant * px);
  const beside = Math.min(tip + 10, w - (n.resultant === 0 ? 132 : 76));
  const value = (v: number) =>
    words.newtons(Math.abs(v) < 0.0005 ? "0" : Math.abs(v).toFixed(Math.abs(v) < 0.1 ? 3 : 2));
  const label = (
    [x, y]: Pt,
    name: string,
    v: number,
    key: string,
    anchor: "start" | "middle" | "end",
  ) => (
    <text x={x} y={y} textAnchor={anchor} className="tr-force-name" data-force={key}>
      <tspan x={x}>{name}</tspan>
      <tspan x={x} dy="1.2em" className="tr-force-value">
        {value(v)}
      </tspan>
    </text>
  );
  return (
    <div ref={box} className="tr-in">
      {w > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} aria-hidden data-way={way}>
          <text className="tr-in-title" x={slim ? 12 : 22} y={24}>
            {words.title}
          </text>
          <text x={slim ? 12 : 22} y={43}>
            {words.way[way]}
          </text>
          <path
            className="tr-in-ramp"
            d={`M${at(-w, ground).map(f).join(" ")}L${at(w, ground).map(f).join(" ")}`}
          />
          {surface !== "wheels" && (
            <path className={`tr-${surface}`} d={quad(-half * 0.3, half * 0.3, ground, -deck)} />
          )}
          <path className="tr-in-body" d={quad(-half, half, -deck, deck)} />
          {Array.from({ length: slabs }, (_, i) => (
            <path
              key={i}
              className="tr-in-load"
              d={quad(
                -half * 0.5,
                half * 0.5,
                deck + i * long * 0.07,
                deck + (i + 0.88) * long * 0.07,
              )}
            />
          ))}
          {[-0.62, 0.62].map((k) => {
            const [x, y] = at(half * k, ground + wheel);
            return <circle key={k} className="tr-in-wheel" cx={x} cy={y} r={wheel} />;
          })}
          <Arrow name="part" from={middle} to={tips.into} />
          <Arrow name="part" from={middle} to={tips.along} />
          <Arrow name="weight" from={middle} to={tips.weight} />
          <Arrow name="normal" from={at(-half * 0.45, ground)} to={tips.normal} />
          <Arrow name="friction" from={drag} to={tips.friction} />
          <Arrow name="resultant" from={over} to={go(over, n.resultant * px, 0)} />
          {label(
            [tips.weight[0] + 8, tips.weight[1] - 4],
            words.weight,
            n.weight,
            "weight",
            "start",
          )}
          {label(
            [tips.into[0] - 8, tips.into[1] + 2],
            slim ? words.intoShort : words.into,
            n.into,
            "part",
            "end",
          )}
          {label(
            [Math.max(tips.along[0], at(half, 0)[0]) + 10, tips.along[1] - 8],
            slim ? words.alongShort : words.along,
            n.along,
            "part",
            "start",
          )}
          {label([tips.normal[0], tips.normal[1] - 24], words.normal, n.normal, "normal", "middle")}
          {label(
            [up ? Math.min(tips.friction[0], drag[0]) - 8 : tips.friction[0] + 8, drag[1] + 18],
            words.friction,
            n.friction,
            "friction",
            up ? "end" : "start",
          )}
          {label(
            [beside, over[1] - (beside < tip + 10 ? 26 : 8)],
            n.resultant === 0 ? words.none : words.resultant,
            n.resultant,
            "resultant",
            "start",
          )}
        </svg>
      )}
    </div>
  );
}
