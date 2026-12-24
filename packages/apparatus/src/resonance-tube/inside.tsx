"use client";

/**
 * Inside the resonance tube, magnified (the redesign's simulations board, ADR 0061): the air in
 * the tube seen from the side, beside the bench. Orange where it is squeezed, blue where it is
 * stretched, with the air itself moving as dots, the two waves that make the standing wave, a sound
 * meter to lower down the tube and a ruler to stretch between two places.
 *
 * It keeps no clock of its own: the bench (live.tsx) tells it each frame it draws, so the air here
 * and the air in the tube are always at the same moment. Every value comes from @pa/physics.
 */
import {
  airAt,
  airWaves,
  echoes,
  endCorrection,
  FORK_TAU,
  forkAmplitude,
  loudness,
  wavelength,
  type ResonanceTube,
} from "@pa/physics";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
} from "react";

import { RESONANCE_TUBE_SETUP, tubeAt, type TubeFrame } from "./live";

/** What the bench drew last, passed on to whoever shows the same moment another way. */
export class TubeFrames {
  private last: TubeFrame | undefined;
  private readonly heard = new Set<(frame: TubeFrame) => void>();
  readonly tell = (frame: TubeFrame) => {
    this.last = frame;
    for (const hear of this.heard) hear(frame);
  };
  /** Calls `hear` with the newest frame, then with each one after it, until the return is called. */
  hear(hear: (frame: TubeFrame) => void) {
    this.heard.add(hear);
    if (this.last) hear(this.last);
    return () => void this.heard.delete(hear);
  }
}

export interface TubeInsideWords {
  readonly title: string;
  readonly squeezed: string;
  readonly stretched: string;
  /** The key of the two waves, and in one word each where there is no room. */
  readonly down: readonly [string, string];
  readonly up: readonly [string, string];
  readonly sum: readonly [string, string];
  /** The key of the sound on its first, second and third way down, and in little room. */
  readonly echoes: readonly (readonly [string, string])[];
  /** Under the meter's number: "squeeze, here". */
  readonly here: string;
  /** Names and values for a screen reader. Depths in cm, the squeeze in percent. */
  readonly meter: string;
  readonly meterValue: (depth: string, squeeze: string) => string;
  readonly ends: readonly [string, string];
  readonly endValue: (depth: string, gap: string) => string;
}

export interface TubeInsideProps {
  /** Mouth to water, or to the open bottom, m. */
  readonly airColumn: number;
  readonly open?: boolean;
  readonly fork: number;
  readonly temperatureC: number;
  readonly rate: number;
  readonly paused: boolean;
  readonly still: boolean;
  /** The tools out on the bench. */
  readonly meter: boolean;
  readonly ruler: boolean;
  readonly waves: boolean;
  /** The first three times the sound goes down the tube, drawn apart. */
  readonly apart?: boolean;
  /** How far down the tube the meter hangs, m. */
  readonly probe: number;
  /** The ruler's two ends, m below the mouth. */
  readonly ends: readonly [number, number];
  readonly onProbe: (depth: number) => void;
  readonly onEnds: (ends: readonly [number, number]) => void;
  readonly frames: TubeFrames;
  readonly words: TubeInsideWords;
}

const DEPTH = RESONANCE_TUBE_SETUP.length;
/** How many places down the column the profile is worked out at. */
const PLACES = 120;
/** How many of them one strip of colour covers: a slow phone draws them all thirty times a second. */
const STRIP = 4;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const cm = (m: number) => (m * 100).toFixed(1);

/** The same scatter of air every time, so a still picture is always the same picture. */
const AIR: readonly (readonly [number, number])[] = (() => {
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 1400 }, () => [next(), next()] as const);
})();

/** The air's largest displacement and pressure at each place, mouth (and a little above) to water. */
function profileOf(tube: ResonanceTube, l: number, fork: number) {
  const e = endCorrection(tube) ?? 0;
  const foot = tube.open ? l + e : l;
  return Array.from({ length: PLACES + 1 }, (_, i) => {
    const depth = clamp(-e + ((foot + e) * i) / PLACES, -e, foot);
    return airAt(tube, l, fork, depth, 0) ?? { displacement: 0, pressure: 0 };
  });
}

interface Place {
  readonly w: number;
  readonly h: number;
  readonly slim: boolean;
  /** The tube on the page: its left edge, its width, its mouth, its foot, and pixels per metre. */
  readonly x: number;
  readonly wide: number;
  readonly top: number;
  readonly bottom: number;
  readonly s: number;
}

function placeOf(w: number, h: number): Place {
  const slim = w < 480;
  const top = slim ? 66 : 74;
  const bottom = Math.max(top + 60, h - (slim ? 66 : 74));
  const wide = Math.min(190, w * (slim ? 0.32 : 0.34));
  return {
    w,
    h,
    slim,
    top,
    bottom,
    wide,
    // Room at its left for the ruler and what it reads.
    x: slim ? 56 : Math.max(172, w * 0.42 - wide / 2),
    s: (bottom - top) / DEPTH,
  };
}

/** The colours, read once from the page's tokens (resonance-tube.css), as a canvas takes no var(). */
const inks = (el: Element) => {
  const css = getComputedStyle(el);
  const of = (name: string) => css.getPropertyValue(`--rt-in-${name}`).trim();
  return {
    squeeze: of("squeeze"),
    stretch: of("stretch"),
    down: of("down"),
    up: of("up"),
    sum: of("sum"),
    air: of("air"),
    water: of("water"),
    deep: of("deep"),
    rim: of("rim"),
    back: of("back"),
    glass: of("glass"),
  };
};

function useSize(box: RefObject<HTMLDivElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    seen.observe(el);
    return () => seen.disconnect();
  }, [box]);
  return size;
}

export function TubeInside(props: TubeInsideProps) {
  const { airColumn, probe, ends, words, onProbe, onEnds, meter, ruler, waves, apart } = props;
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const number = useRef<SVGTextElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const size = useSize(box);
  const at = useMemo(() => placeOf(size.w, size.h), [size]);
  const latest = useRef({ props, at });
  latest.current = { props, at };
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    const cv = canvas.current;
    const c = cv?.getContext("2d");
    if (!cv || !c) return;
    const ink = inks(cv);
    let last: TubeFrame | undefined;
    let known = "";
    let profile: ReturnType<typeof profileOf> = [];

    const draw = (frame: TubeFrame) => {
      last = frame;
      const { props: p, at: g } = latest.current;
      if (!g.w || !g.h) return;
      // A small view has few pixels to a line already: past this, a slow phone pays and nobody sees.
      const dpr = Math.min(g.slim ? 1.5 : 2, window.devicePixelRatio || 1);
      const [w, h] = [Math.round(g.w * dpr), Math.round(g.h * dpr)];
      if (cv.width !== w || cv.height !== h) {
        cv.width = w;
        cv.height = h;
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, g.w, g.h);

      const tube = tubeAt(p.temperatureC, p.open);
      const l = frame.airColumn;
      const e = endCorrection(tube) ?? 0;
      // Where the moving air ends: at the water, or a little past an open bottom.
      const foot = p.open ? l + e : l;
      const key = `${l.toFixed(5)} ${p.fork} ${p.temperatureC} ${p.open}`;
      if (key !== known) {
        known = key;
        profile = profileOf(tube, l, p.fork);
      }
      const y = (depth: number) => g.top + depth * g.s;
      const ring = p.still ? 1 : (forkAmplitude(frame.clock - frame.struck, FORK_TAU) ?? 0);
      // At real time the air moves hundreds of times a second: still dots in a haze of both colours.
      const blur = p.rate >= 1 && !p.paused && !p.still;
      const phase = blur || p.still ? 0 : 2 * Math.PI * p.fork * frame.clock;
      const swing = ring * Math.cos(phase);
      const { x, wide, top } = g;
      // Open at the bottom, the tube is only as long as its air.
      const bottom = p.open ? y(l) : g.bottom;

      c.fillStyle = ink.back;
      c.fillRect(x, top, wide, bottom - top);
      // Squeezed air glows one colour and stretched air the other, by its pressure at each place.
      const glow = (colour: string, share: (pressure: number) => number) => {
        c.fillStyle = colour;
        // Each place's strip meets the next on a whole pixel, so no line shows between them.
        for (let i = 0; i < PLACES; i += STRIP) {
          const a = share(profile[i + STRIP / 2]?.pressure ?? 0);
          if (a < 0.004) continue;
          const from = Math.max(top, Math.round(y(-e + ((foot + e) * i) / PLACES)));
          const to = Math.min(bottom, Math.round(y(-e + ((foot + e) * (i + STRIP)) / PLACES)));
          if (to <= from) continue;
          c.globalAlpha = Math.min(0.55, a);
          c.fillRect(x, from, wide, to - from);
        }
        c.globalAlpha = 1;
      };
      if (blur) {
        glow(ink.squeeze, (q) => Math.abs(q) * ring * 0.22);
        glow(ink.stretch, (q) => Math.abs(q) * ring * 0.22);
      } else {
        glow(ink.squeeze, (q) => q * swing * 0.5);
        glow(ink.stretch, (q) => -q * swing * 0.5);
      }
      // The air: each dot moved along the tube by the wave, drawn far bigger than it really is.
      c.fillStyle = ink.air;
      const far = blur ? 0 : swing * (g.slim ? 9 : 15);
      c.beginPath();
      // As many as the column has room for, so a short column is not a solid block of them.
      for (const [across, down] of AIR.slice(
        0,
        g.slim ? Math.min(360, Math.round(100 + 600 * l)) : Math.round(200 + 1200 * l),
      )) {
        const m = profile[Math.round(down * PLACES)]?.displacement ?? 0;
        const q = y(down * (foot + e) - e) - m * far;
        if (q < y(foot) - 1) c.rect(x + 4 + across * (wide - 8), q, 1.8, 1.8);
      }
      c.fill();
      // The water that closes the tube.
      if (!p.open) {
        const deep = c.createLinearGradient(0, y(l), 0, bottom);
        deep.addColorStop(0, ink.water);
        deep.addColorStop(1, ink.deep);
        c.fillStyle = deep;
        c.fillRect(x, y(l), wide, bottom - y(l));
        c.fillStyle = ink.rim;
        c.beginPath();
        c.ellipse(x + wide / 2, y(l), wide / 2, Math.min(6, wide / 18), 0, 0, Math.PI * 2);
        c.fill();
      }
      // The glass, clear in the middle and bright at its two edges.
      for (const [from, to, a] of [
        [x - 9, x - 5, 0.8],
        [x - 5, x, 0.3],
        [x + 3, x + 9, 0.12],
        [x + wide, x + wide + 5, 0.3],
        [x + wide + 5, x + wide + 9, 0.8],
      ] as const) {
        c.globalAlpha = a;
        c.fillStyle = ink.glass;
        c.fillRect(from, top, to - from, bottom - top);
      }
      c.globalAlpha = 1;

      if (p.waves || p.apart) {
        const mid = x + wide / 2;
        const across = wide * 0.44 * ring;
        const loud = loudness(tube, l, p.fork);
        const line = (colour: string, thick: number, of: (depth: number) => number) => {
          c.strokeStyle = colour;
          c.lineWidth = thick;
          c.lineJoin = "round";
          c.beginPath();
          for (let i = 0; i <= PLACES; i += 2) {
            const depth = -e + ((foot + e) * i) / PLACES;
            c.lineTo(mid + of(clamp(depth, -e, foot)) * across, y(depth));
          }
          c.stroke();
        };
        // The two waves at each place, worked out once for the three lines.
        const pairs = p.apart
          ? []
          : Array.from(
              { length: PLACES + 1 },
              (_, i) =>
                airWaves(
                  tube,
                  l,
                  p.fork,
                  clamp(-e + ((foot + e) * i) / PLACES, -e, foot),
                  phase,
                  loud,
                ) ?? { down: 0, up: 0 },
            );
        const both = (depth: number) =>
          pairs[Math.round(((depth + e) / (foot + e)) * PLACES)] ?? { down: 0, up: 0 };
        const added = (depth: number) => both(depth).down + both(depth).up;
        if (p.apart) {
          // Each time down, a little smaller and later than the last by what the round trip took. At
          // a resonance they lie on one another, which is why the sound builds up.
          const all = echoes(tube, l, p.fork);
          const k = (2 * Math.PI) / (wavelength(tube, p.fork) ?? 1);
          if (all && !blur)
            [ink.down, ink.sum, ink.up].forEach((colour, n) =>
              line(
                colour,
                3 - n * 0.7,
                (depth) => 0.8 * all.kept ** n * Math.cos(phase - k * (depth + e) - n * all.late),
              ),
            );
        } else if (blur) {
          // Too fast to follow: only how far the air swings each way.
          line(ink.sum, 1.5, added);
          line(ink.sum, 1.5, (depth) => -added(depth));
        } else {
          line(ink.down, 2, (depth) => both(depth).down);
          line(ink.up, 2, (depth) => both(depth).up);
          line(ink.sum, 3.5, added);
        }
      }

      // The meter reads the size of the pressure's swing where it hangs.
      if (p.meter) {
        const depth = Math.min(p.probe, l - 0.005);
        const q = Math.abs(airAt(tube, l, p.fork, depth, 0)?.pressure ?? 0) * ring;
        const text = `${(q * 100).toFixed(0)}%`;
        const spoken = p.words.meterValue(cm(depth), (q * 100).toFixed(0));
        if (number.current && number.current.textContent !== text)
          number.current.textContent = text;
        if (handle.current && handle.current.getAttribute("aria-valuetext") !== spoken)
          handle.current.setAttribute("aria-valuetext", spoken);
      }
    };
    redraw.current = () => last && draw(last);
    return props.frames.hear(draw);
  }, [props.frames]);

  // What the visitor changes here is drawn at once, whether or not the bench is moving.
  useEffect(() => redraw.current());

  const y = (depth: number) => at.top + depth * at.s;
  const depthAt = (event: PointerEvent) => {
    const from = box.current?.getBoundingClientRect().top ?? 0;
    return clamp((event.clientY - from - at.top) / at.s, 0, DEPTH);
  };
  const round = (depth: number) => Math.round(clamp(depth, 0, DEPTH) * 1000) / 1000;
  /** A handle that follows the pointer up and down, and the arrow keys. */
  const grip = (value: number, step: number, set: (depth: number) => void) => ({
    tabIndex: 0,
    role: "slider" as const,
    "aria-orientation": "vertical" as const,
    "aria-valuemin": 0,
    "aria-valuemax": DEPTH * 100,
    "aria-valuenow": Math.round(value * 1000) / 10,
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus({ preventScroll: true });
      set(round(depthAt(event)));
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) set(round(depthAt(event)));
    },
    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
      const by = event.shiftKey ? step * 10 : step;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") set(round(value + by));
      else if (event.key === "ArrowUp" || event.key === "ArrowLeft") set(round(value - by));
      else if (event.key === "Home") set(0);
      else if (event.key === "End") set(DEPTH);
      else return;
      event.preventDefault();
    },
  });

  const hang = Math.min(probe, airColumn - 0.005);
  const micX = at.x + at.wide * 0.62;
  const boxX = at.x + at.wide + (at.slim ? 14 : 24);
  const boxW = Math.min(132, at.w - boxX - 6);
  const armY = at.top - 14;
  const rulerX = at.slim ? 6 : at.x - 48;
  const upper = Math.min(...ends);
  const lower = Math.max(...ends);
  const gap = lower - upper;
  const marks = Math.floor(gap * 100 + 1e-6);

  return (
    <div
      ref={box}
      className="rt-in"
      data-inside
      data-probe={hang.toFixed(3)}
      data-gap={gap.toFixed(3)}
    >
      <canvas ref={canvas} aria-hidden="true" />
      {at.w > 0 && (
        <>
          <svg width={at.w} height={at.h} aria-hidden="true">
            <text className="rt-in-title" x={at.slim ? 8 : 18} y={at.slim ? 18 : 28}>
              {words.title}
            </text>
            <g transform={`translate(${at.slim ? 8 : 18} ${at.slim ? 28 : 38})`}>
              <rect className="rt-in-squeezed" width="12" height="12" />
              <text className="rt-in-key" x="18" y="10.5">
                {words.squeezed}
              </text>
              <rect className="rt-in-stretched" x={at.slim ? 84 : 92} width="12" height="12" />
              <text className="rt-in-key" x={at.slim ? 102 : 110} y="10.5">
                {words.stretched}
              </text>
            </g>
            {(waves || apart) &&
              (apart
                ? ([
                    ["down", words.echoes[0]!],
                    ["sum", words.echoes[1]!],
                    ["up", words.echoes[2]!],
                  ] as const)
                : ([
                    ["down", words.down],
                    ["up", words.up],
                    ["sum", words.sum],
                  ] as const)
              ).map(([which, name], i) => (
                <g
                  key={which}
                  transform={`translate(${boxX} ${at.bottom - 58 + i * 22})`}
                  className="rt-in-key"
                >
                  <rect
                    className={`rt-in-${which}`}
                    width={at.slim ? 10 : 16}
                    height="3"
                    y="-1.5"
                  />
                  <text x={at.slim ? 14 : 24} y="4.5">
                    {name[at.slim ? 1 : 0]}
                  </text>
                </g>
              ))}
            {meter && (
              <g data-meter>
                <path
                  className="rt-in-stem"
                  d={`M${micX} ${y(hang)}V${armY}H${boxX + boxW / 2}V${at.top + 4}`}
                />
                <circle className="rt-in-mic" cx={micX} cy={y(hang)} r="9" />
                <path
                  className="rt-in-mesh"
                  d={`M${micX - 5} ${y(hang)}h10M${micX} ${y(hang) - 5}v10`}
                />
                <rect
                  className="rt-in-case"
                  x={boxX}
                  y={at.top + 4}
                  width={boxW}
                  height={at.slim ? 58 : 84}
                />
                <rect
                  className="rt-in-lcd"
                  x={boxX + (at.slim ? 5 : 10)}
                  y={at.top + (at.slim ? 9 : 14)}
                  width={boxW - (at.slim ? 10 : 20)}
                  height={at.slim ? 28 : 40}
                />
                <text
                  ref={number}
                  className="rt-in-number"
                  data-slim={at.slim ? "" : undefined}
                  x={boxX + boxW / 2}
                  y={at.top + (at.slim ? 30 : 44)}
                />
                <text className="rt-in-here" x={boxX + boxW / 2} y={at.top + (at.slim ? 53 : 75)}>
                  {words.here}
                </text>
              </g>
            )}
            {ruler && (
              <g data-ruler>
                <rect
                  className="rt-in-wood"
                  x={rulerX}
                  y={y(upper)}
                  width="26"
                  height={Math.max(1, gap * at.s)}
                />
                <path
                  className="rt-in-ticks"
                  d={Array.from({ length: marks + 1 }, (_, i) =>
                    at.s < 420 && i % 2
                      ? ""
                      : `M${rulerX + 26} ${(y(upper) + (i / 100) * at.s).toFixed(1)}h${i % 10 ? (i % 5 ? -6 : -10) : -18}`,
                  ).join("")}
                />
                {ends.map((end, i) => (
                  <rect
                    key={i}
                    className="rt-in-end"
                    x={rulerX - 5}
                    y={y(end) - 3}
                    width="36"
                    height="6"
                  />
                ))}
                <text
                  className="rt-in-gap"
                  data-slim={at.slim ? "" : undefined}
                  x={at.slim ? 2 : rulerX - 16}
                  y={
                    at.slim
                      ? Math.min(at.bottom + 16, y(lower) + 24)
                      : (y(upper) + y(lower)) / 2 + 6
                  }
                >
                  {cm(gap)} cm
                </text>
              </g>
            )}
          </svg>
          {meter && (
            <div
              ref={handle}
              className="rt-in-grip"
              data-tool="meter"
              aria-label={words.meter}
              {...grip(hang, 0.01, onProbe)}
              style={{ left: at.x, width: at.wide, top: y(hang) - 22, height: 44 }}
            />
          )}
          {ruler &&
            ([0, 1] as const).map((i) => (
              <div
                key={i}
                className="rt-in-grip"
                data-tool="ruler"
                aria-label={words.ends[i]}
                {...grip(ends[i], 0.001, (d) => onEnds(i === 0 ? [d, ends[1]] : [ends[0], d]))}
                aria-valuetext={words.endValue(cm(ends[i]), cm(gap))}
                style={{ left: rulerX - 9, width: 44, top: y(ends[i]) - 14, height: 28 }}
              />
            ))}
        </>
      )}
    </div>
  );
}
