"use client";

/**
 * The circuit with its voltage drawn as height (ADR 0061's second half of the stage). The battery
 * lifts the charge; each lamp lets it down again. Along any path the lamps share one drop between
 * them: in series all of them do, and in parallel each has the whole of it to itself. The heights are the model's volts and the dots
 * move as fast as its current; where paths join, there are as many more dots as there are paths.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { glowColour, seen } from "./glow";
import type { LampsSetup } from "./live";

export interface LampsInsideWords {
  readonly title: string;
  readonly volts: (v: string) => string;
  readonly amps: (ma: string) => string;
  readonly lamp: (n: number) => string;
  readonly battery: string;
  readonly gap: string;
}

export interface LampsInsideProps {
  readonly setup: LampsSetup;
  readonly glow: readonly { readonly light: number; readonly temperature: number }[];
  /** Volts across the battery, and each lamp's volts and amperes. */
  readonly battery: number;
  /** What its cells lift the charge by, V: more than that while some is lost inside it. */
  readonly emf: number;
  readonly each: readonly { readonly volts: number; readonly current: number }[];
  /** The top of the view, V, and the current that moves the dots at full speed, A. */
  readonly most: number;
  readonly full: number;
  readonly charge: boolean;
  readonly paused: boolean;
  readonly still: boolean;
  readonly words: LampsInsideWords;
}

/** Dot to dot, px, and px a second at a lamp's full current. */
const [APART, SPEED] = [24, 60];

export function LampsInside(props: LampsInsideProps) {
  const { setup: s, glow, battery, each, most, full, words } = props;
  const box = useRef<HTMLDivElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seenSize = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    seenSize.observe(el);
    return () => seenSize.disconnect();
  }, []);

  const slim = w < 380;
  const pad = slim ? 12 : 26;
  const n = s.lamps;
  /** The lamps each way round goes through, from the battery's plus to its minus. */
  const all = each.map((_, i) => i);
  const ways: number[][] =
    s.join === "parallel"
      ? all.map((i) => [i])
      : s.join === "then"
        ? [
            [0, 1],
            [0, 2],
          ]
        : s.join === "beside"
          ? [[0, 1], [2]]
          : [all];
  // The tray of tools lies over the foot of the view; under the ground line go two rows of words.
  const ground = Math.max(110, h - 64 - (slim ? 46 : 60));
  const top = slim ? 62 : 74;
  const y = (v: number) => ground - (v / most) * (ground - top);
  const cell = slim ? 20 : 34;
  const start = pad + cell;
  const step = (w - pad - start) / n;
  const run = Math.min(slim ? 22 : 40, step * 0.4);
  const at = (i: number) => start + step * (i + 0.5);
  /** The height each lamp starts from: what the lamps before it on its way have left. */
  const from: number[] = [];
  for (const way of ways) {
    // The switch is the first thing on every way: open, it has the whole drop to itself.
    let level = s.open ? 0 : battery;
    for (const i of way) {
      from[i] = level;
      level -= each[i]!.volts;
    }
  }
  const f = (v: number) => v.toFixed(1);
  /** Down through a lamp; the charge's own path stops at a gap and goes on after it. */
  const slope = (i: number, over: "L" | "M") =>
    `L${f(at(i) - run / 2)} ${f(y(from[i]!))}${over}${f(at(i) + run / 2)} ${f(y(from[i]! - each[i]!.volts))}`;
  const stub = Math.min(16, step * 0.2);
  const up = `M${f(start)} ${f(ground)}V${f(y(battery))}`;
  const loop = (is: readonly number[], charge = false) =>
    `${s.open ? `${up}h${f(stub)}M${f(start + 2 * stub)} ${f(ground)}` : up}${is.map((i) => slope(i, charge && s.out.includes(i) ? "M" : "L")).join("")}L${f(at(is.at(-1)!) + run / 2)} ${f(ground)}H${f(start)}`;
  const paths = ways.map((way, i) => ({
    d: loop(way),
    dots: loop(way, true),
    // What flows this way is what flows through its last lamp.
    amps: each[way.at(-1)!]!.current,
    i,
  }));
  return (
    <div
      ref={box}
      className="lp-in"
      data-paused={props.paused || undefined}
      data-still={props.still || undefined}
    >
      {w > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} aria-hidden>
          <text className="lp-in-title" x={pad} y={26}>
            {words.title}
          </text>
          <path className="lp-ground" d={`M${pad} ${f(ground)}H${f(w - pad)}`} />
          {paths.map((p) => (
            <path key={`t${p.i}`} className="lp-track" d={p.d} />
          ))}
          {/* What the cells give, where the battery's own resistance keeps some of it. */}
          {props.emf - battery > 0.1 && (
            <rect
              className="lp-lost"
              x={start - cell * 0.75}
              y={y(props.emf)}
              width={cell * 0.5}
              height={y(battery) - y(props.emf)}
            />
          )}
          {/* The battery: a step up for each cell. */}
          {Array.from({ length: s.cells }, (_, i) => {
            const high = (ground - y(battery)) / s.cells;
            return (
              <rect
                key={i}
                className="lp-cell"
                x={start - cell * 0.75}
                y={ground - high * (i + 1) + 1}
                width={cell * 0.5}
                height={Math.max(1, high - 2)}
              />
            );
          })}
          {/* The open switch: its lever stands off the end it should meet, and the drop is all there. */}
          {s.open && (
            <>
              <path
                className="lp-lever"
                d={`M${f(start + stub)} ${f(y(battery))}l${f(stub * 1.1)} ${f(-stub)}`}
              />
              <path
                className="lp-lost"
                d={`M${f(start + 2 * stub)} ${f(y(battery))}V${f(ground)}`}
              />
            </>
          )}
          {props.charge &&
            paths.map((p) => (
              <path
                key={`c${p.i}`}
                className="lp-charge"
                data-path={p.i}
                data-moving={p.amps > 0 || undefined}
                d={p.dots}
                style={
                  {
                    strokeDasharray: `0 ${APART}`,
                    "--lp-from": (p.i * APART) / paths.length,
                    "--lp-to": (p.i * APART) / paths.length - APART,
                    strokeDashoffset: (p.i * APART) / paths.length,
                    animationDuration: `${p.amps > 0 ? (APART / ((p.amps / full) * SPEED)).toFixed(3) : 1}s`,
                  } as CSSProperties
                }
              />
            ))}
          {each.map((e, i) => {
            const gone = s.out.includes(i);
            const mid = [at(i), y(from[i]! - e.volts / 2)] as const;
            const g = glow[i]!;
            const bright = gone ? 0 : seen(g.light);
            return (
              <g key={i} data-drop={i}>
                {bright > 0.02 && (
                  <circle
                    cx={mid[0]}
                    cy={mid[1]}
                    r={10 + 16 * bright}
                    fill={glowColour(g.temperature)}
                    opacity={0.35 * bright}
                  />
                )}
                <circle
                  className="lp-lamp"
                  data-gone={gone || undefined}
                  cx={mid[0]}
                  cy={mid[1]}
                  r={slim ? 8 : 11}
                  style={
                    bright > 0.02 ? { fill: glowColour(g.temperature), fillOpacity: bright } : {}
                  }
                />
                {!gone && (
                  <path
                    className="lp-cross"
                    d={`M${f(mid[0] - 6)} ${f(mid[1] - 6)}l12 12m0 -12l-12 12`}
                  />
                )}
                <text
                  x={at(i)}
                  y={ground + (slim ? 22 : 27)}
                  textAnchor="middle"
                  className="lp-in-strong"
                >
                  {gone ? words.gap : words.volts(e.volts.toFixed(slim ? 1 : 2))}
                </text>
                <text x={at(i)} y={ground + (slim ? 37 : 46)} textAnchor="middle">
                  {slim
                    ? words.amps((e.current * 1e3).toFixed(0))
                    : `${words.lamp(i + 1)}, ${words.amps((e.current * 1e3).toFixed(0))}`}
                </text>
              </g>
            );
          })}
          <text
            className="lp-in-strong"
            x={props.emf - battery > 0.1 ? start + 6 : pad}
            y={y(battery) - (s.open ? 22 : 12)}
          >
            {slim
              ? words.volts(battery.toFixed(1))
              : `${words.battery} ${words.volts(battery.toFixed(2))}`}
          </text>
        </svg>
      )}
    </div>
  );
}
