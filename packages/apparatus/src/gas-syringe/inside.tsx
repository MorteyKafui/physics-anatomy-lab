"use client";

/**
 * Inside the syringe (ADR 0061's second half of the stage): its molecules, slowed, and under them how
 * fast they go. The pressure is their blows on the plunger, which the view can show as they land, and
 * count over a time the visitor chooses.
 * Every speed comes from @pa/physics.
 */
import { averageSpeed, GASES, speedShare } from "@pa/physics";
import { useEffect, useMemo, useRef, useState } from "react";

import { tintOf } from "./live";
import { crowd, step, type Hit } from "./molecules";

/** So many times slower than they go. */
export const SLOWED = 10_000;
/** Molecules to a dot. */
export const EACH = 1e19;

export interface SyringeInsideWords {
  /** On the curve of air at the same temperature, drawn beside another gas's: "air". */
  readonly asAir: string;
  readonly dots: string;
  readonly speeds: string;
  readonly average: (v: string) => string;
  readonly axis: string;
  /** "Count the blows for", "5 s", "42 so far", "81 blows in 5 s", "before: 43 in 5 s". */
  readonly count: string;
  /** The same where there is little room: "Count for". */
  readonly countShort: string;
  readonly seconds: (n: number) => string;
  readonly counting: (n: number) => string;
  readonly counted: (n: number, seconds: number) => string;
  readonly before: (n: number, seconds: number) => string;
}

export interface SyringeInsideProps {
  readonly volume: number;
  readonly most: number;
  readonly kelvin: number;
  /** A mole of it, kg: the lighter the gas, the faster its molecules. */
  readonly molarMass: number;
  /** "Inside the syringe: helium". */
  readonly title: string;
  readonly molecules: number;
  readonly hits: boolean;
  readonly paused: boolean;
  readonly still: boolean;
  readonly words: SyringeInsideWords;
}

/** How long the blows can be counted for, s of the view. */
const TIMES = [2, 5, 10] as const;
interface Count {
  readonly blows: number;
  readonly seconds: number;
}

/** The barrel at its fullest, m long. */
const LONG = 0.107;
const AIR = GASES.air.molarMass;
/** The tallest a gas's graph of speeds gets: at its coldest, at its likeliest speed. */
const peak = (molarMass: number) =>
  speedShare(273.15, averageSpeed(273.15, molarMass) * 0.886, molarMass);
/** The fastest speed on the graph, m/s, and its marks: a light gas needs a longer axis. */
const axisOf = (molarMass: number) =>
  molarMass < 0.01
    ? { fastest: 3500, marks: [0, 1000, 2000] }
    : { fastest: 1400, marks: [0, 500, 1000] };

export function SyringeInside(props: SyringeInsideProps) {
  const { volume, most, kelvin, molarMass, words } = props;
  const { fastest, marks } = axisOf(molarMass);
  const tallest = Math.max(peak(molarMass), peak(AIR));
  const box = useRef<HTMLDivElement>(null);
  const [{ w, h }, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);

  const slim = w < 380;
  const pad = slim ? 12 : 26;
  const base = h - 64; // the tray of tools lies over the foot of the view
  const top = slim ? 40 : 58;
  const tall = Math.max(40, Math.min(190, (base - top) * (slim ? 0.42 : 0.4)));
  const px = (w - 2 * pad - 22) / LONG;
  const long = (LONG * volume * px) / most;
  const count = Math.round(props.molecules / EACH);

  // The count going on, and the last two that are over.
  const tally = useRef<{ blows: number; left: number; seconds: number } | null>(null);
  const [going, setGoing] = useState<number | null>(null);
  const [counts, setCounts] = useState<readonly Count[]>([]);
  const said = useRef<HTMLSpanElement>(null);
  const sayCount = words.counting;
  const start = (seconds: number) => {
    tally.current = { blows: 0, left: seconds, seconds };
    setGoing(seconds);
  };
  // A count is of one set-up: changing it, or putting the tool away, ends a count that is going on.
  useEffect(() => {
    tally.current = null;
    setGoing(null);
  }, [volume, kelvin, molarMass, count, props.hits]);

  // The dots, moving: each frame writes them straight into the drawing.
  const all = useMemo(() => crowd(400), []);
  const hits = useRef<Hit[]>([]);
  const dots = useRef<SVGPathElement>(null);
  const flash = useRef<SVGPathElement>(null);
  const now = useRef({ count, long, tall, px, kelvin, molarMass, hits: props.hits, pad, top });
  now.current = { count, long, tall, px, kelvin, molarMass, hits: props.hits, pad, top };
  useEffect(() => {
    if (!w) return;
    const paint = () => {
      const s = now.current;
      let d = "";
      for (let i = 0; i < s.count; i++) {
        const m = all[i]!;
        d += `M${(s.pad + 4 + m.x * (s.long - 8)).toFixed(1)} ${(s.top + 4 + m.y * (s.tall - 8)).toFixed(1)}h0`;
      }
      dots.current?.setAttribute("d", d);
      let f = "";
      if (s.hits)
        for (const { y, age } of hits.current)
          f += `M${(s.pad + s.long + 2).toFixed(1)} ${(s.top + 4 + y * (s.tall - 8)).toFixed(1)}h${(9 * (1 - age / 0.25)).toFixed(1)}`;
      flash.current?.setAttribute("d", f);
    };
    paint();
    if (props.paused || props.still) return;
    let frame = 0;
    let last = 0;
    const tick = (time: number) => {
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0;
      last = time;
      const s = now.current;
      // One part of the velocity's spread, √(R T ⁄ M), from the average speed √(8 R T ⁄ π M).
      const drawn =
        (averageSpeed(s.kelvin, s.molarMass) * Math.sqrt(Math.PI / 8) * s.px * dt) / SLOWED;
      for (const hit of hits.current) hit.age += dt;
      hits.current = hits.current.filter((x) => x.age < 0.25);
      const had = hits.current.length;
      step(all.slice(0, s.count), drawn / s.long, drawn / s.tall, hits.current);
      const c = tally.current;
      if (c) {
        c.blows += hits.current.length - had;
        c.left -= dt;
        if (said.current) said.current.textContent = sayCount(c.blows);
        if (c.left <= 0) {
          tally.current = null;
          setGoing(null);
          setCounts((last) => [...last, { blows: c.blows, seconds: c.seconds }].slice(-2));
        }
      }
      paint();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [
    all,
    w,
    h,
    props.paused,
    props.still,
    volume,
    kelvin,
    molarMass,
    count,
    props.hits,
    sayCount,
  ]);

  const f1 = (v: number) => v.toFixed(1);
  const face = pad + long;
  // With motion reduced nothing moves, so there is nothing to count.
  const counter = props.hits && !props.still;
  const chart = {
    top: top + tall + (slim ? 40 : 62) + (counter ? (slim ? 52 : 38) : 0),
    bottom: base - 26,
  };
  const [older, newest] = counts.length > 1 ? counts : [undefined, counts[0]];
  const sx = (v: number) => pad + (v / fastest) * (w - 2 * pad);
  const sy = (share: number) =>
    chart.bottom - (share / tallest) * (chart.bottom - chart.top) * 0.94;
  const curveOf = (mass: number) =>
    Array.from({ length: 101 }, (_, i) => (i / 100) * fastest)
      .map((v, i) => `${i ? "L" : "M"}${f1(sx(v))} ${f1(sy(speedShare(kelvin, v, mass)))}`)
      .join("");
  const curve = curveOf(molarMass);
  const mean = averageSpeed(kelvin, molarMass);
  // Air's likeliest speed, where its name goes on its curve.
  const airPeak = averageSpeed(kelvin, AIR) * 0.886;
  const room = chart.bottom - chart.top > 34;
  return (
    <div
      ref={box}
      className="gs-in"
      data-dots={count}
      style={{ "--gs-tint": tintOf(kelvin - 273.15) } as React.CSSProperties}
    >
      {w > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} aria-hidden>
          <text className="gs-in-title" x={pad} y={26}>
            {props.title}
          </text>
          {!slim && (
            <text x={pad} y={45}>
              {words.dots}
            </text>
          )}
          <rect className="gs-in-gas" x={pad} y={top} width={long} height={tall} />
          <path ref={dots} className="gs-dots" />
          <rect className="gs-in-piston" x={face} y={top} width={12} height={tall} />
          <path ref={flash} className="gs-hits" />
          <path className="gs-in-rod" d={`M${f1(face + 12)} ${f1(top + tall / 2)}H${w}`} />
          <path className="gs-in-wall" d={`M${w} ${top}H${pad}V${f1(top + tall)}H${w}`} />
          {room && (
            <g data-speeds>
              <text className="gs-in-title" x={pad} y={chart.top - 12}>
                {words.speeds}
              </text>
              <path
                className="gs-speeds"
                d={`${curve}L${f1(sx(fastest))} ${f1(chart.bottom)}H${pad}Z`}
              />
              {molarMass !== AIR && (
                <g data-as-air="">
                  <path className="gs-as-air" d={curveOf(AIR)} />
                  <text x={sx(airPeak * 1.6) + 5} y={sy(speedShare(kelvin, airPeak * 1.45, AIR))}>
                    {words.asAir}
                  </text>
                </g>
              )}
              <path className="gs-in-axis" d={`M${pad} ${f1(chart.bottom)}H${f1(w - pad)}`} />
              <path
                className="gs-mean"
                d={`M${f1(sx(mean))} ${f1(chart.bottom)}V${f1(chart.top + 4)}`}
              />
              <text
                // On a phone it goes past the curves, not over them.
                x={slim ? w - pad : sx(mean) + 6}
                y={chart.top + (slim ? 4 : 12)}
                textAnchor={slim ? "end" : "start"}
              >
                {words.average(mean.toFixed(0))}
              </text>
              {marks.map((v) => (
                <text key={v} x={sx(v)} y={chart.bottom + 16} textAnchor={v ? "middle" : "start"}>
                  {v}
                </text>
              ))}
              <text x={w - pad} y={chart.bottom + 16} textAnchor="end">
                {words.axis}
              </text>
            </g>
          )}
        </svg>
      )}
      {w > 0 && counter && (
        <div className="gs-count" style={{ left: pad, right: pad, top: top + tall + 10 }}>
          <span className="gs-count-do" role="group" aria-label={words.count}>
            <span aria-hidden>{slim ? words.countShort : words.count}</span>
            {TIMES.map((seconds) => (
              <button
                key={seconds}
                type="button"
                aria-pressed={going === seconds}
                onClick={() => start(seconds)}
              >
                {words.seconds(seconds)}
              </button>
            ))}
          </span>
          {going !== null ? (
            <span ref={said} data-counting="">
              {words.counting(0)}
            </span>
          ) : (
            <span role="status" data-counted={newest?.blows}>
              {newest && <b>{words.counted(newest.blows, newest.seconds)}</b>}{" "}
              {older && words.before(older.blows, older.seconds)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
