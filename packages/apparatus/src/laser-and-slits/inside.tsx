"use client";

/**
 * The laser's screen seen straight on, magnified, as it looks with the lights off (ADR 0061's second
 * half of the stage): the real stripes are a couple of millimetres apart. The light meter's probe
 * slides along it. Under it, one at a time: "Waves meeting" shows the light from neighbouring slits
 * arriving there, in step where it is bright, half a wave out where it is dark; "Two paths" shows the
 * two ways it came, close to the slits, with the piece that one has over the other. Every value comes
 * from @pa/physics.
 */
import { pathDifference, singleSlitIntensity } from "@pa/physics";
import { useEffect, useRef, useState } from "react";

import { brightness, lightInk, slitsOf, strip, type Light } from "./light";
import { drawnFrequency } from "./live";

export interface ScreenInsideWords {
  /** In full, and where there is little room. */
  readonly title: readonly [string, string];
  readonly mm: readonly [string, string];
  /** The probe's slider, and its value in words: place in mm, brightness in percent. */
  readonly probe: string;
  readonly probeValue: (y: string, percent: string) => string;
  readonly one: string;
  readonly next: string;
  readonly sum: string;
  /** "One path is 1.50 wavelengths longer". */
  readonly path: (waves: string, short: boolean) => string;
  readonly alone: string;
  /** The two paths: "Extra path: 0.51 wavelengths, 333 nm", and that the angle is drawn bigger. */
  readonly extra: (waves: string, nm: string, short: boolean) => string;
  readonly angle: string;
}

export interface ScreenInsideProps {
  readonly light: Light;
  readonly probe: number;
  /** How far the view and the probe reach each side of the middle, m, and the probe's step. */
  readonly half: number;
  readonly step: number;
  readonly waves: boolean;
  readonly paths: boolean;
  readonly paused: boolean;
  readonly still: boolean;
  readonly onProbe: (metres: number) => void;
  readonly words: ScreenInsideWords;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Waves shown side by side, and points on each. */
const SHOWN = 4;
const POINTS = 96;

/** Where the two paths leave the slits, in pixels: a diagram, with the angle and the waves magnified. */
function pathsOf(apart: number, up: boolean, area: { x: number; y: number; w: number; h: number }) {
  const between = Math.min(area.h * 0.52, 88);
  const longest = 0.62 * between;
  // A wave is drawn this long, unless the extra piece would then be too much for the picture.
  const wave = Math.min(area.w < 260 ? 18 : 28, apart > 0 ? longest / apart : Infinity);
  const extra = apart * wave;
  const sine = extra / between;
  const cosine = Math.sqrt(1 - sine * sine);
  const mid = area.y + area.h / 2;
  // The slit further from the meter is the one the light leaves on its way past the other.
  const sign = up ? 1 : -1;
  const near = { x: area.x, y: mid - (sign * between) / 2 };
  const far = { x: area.x, y: mid + (sign * between) / 2 };
  const along = { x: cosine, y: -sign * sine };
  const reach = (from: { x: number; y: number }) => {
    const side = (area.x + area.w - from.x) / along.x;
    const edge = along.y < 0 ? area.y - from.y : area.y + area.h - from.y;
    return Math.min(side, Math.abs(along.y) < 1e-6 ? Infinity : edge / along.y);
  };
  return { between, wave, extra, near, far, along, reach, mid };
}

export function ScreenInside(props: ScreenInsideProps) {
  const { light: l, probe, half, step, waves, paths, words, onProbe } = props;
  const under = waves || paths;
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
  const short = slim ? 1 : 0;
  const pad = slim ? 14 : 26;
  const top = 44;
  const foot = 62; // the scale and the probe's grip
  const base = h - 64; // the tray of tools lies over the foot of the view
  const stripH = under ? clamp(base * 0.25, 40, 130) : clamp(base - top - foot, 60, 260);
  const x = (y: number) => pad + ((y + half) / (2 * half)) * (w - 2 * pad);
  const level = brightness(l, probe);
  const mm = probe * 1e3;
  const apart =
    l.count > 1 ? Math.abs(pathDifference(probe, l.distance, l.spacing)) / l.wavelength : 0;
  const picture = w > 0 ? strip(l, half, l.grating ? 1600 : 600) : "";

  // The waves, moving: each frame writes the three lines straight into the drawing.
  const lines = useRef<(SVGPathElement | null)[]>([]);
  const rowTop = top + stripH + foot + 8;
  const rowH = Math.max(16, (base - rowTop - 30) / 3);
  const crests = useRef<(SVGPathElement | null)[]>([]);
  const area = {
    x: pad + 24,
    y: rowTop,
    w: Math.max(20, w - 2 * pad - 24),
    h: Math.max(20, base - rowTop - 34),
  };
  const now = { l, probe, apart, level, w, rowTop, rowH, pad, slim, area, waves };
  const latest = useRef(now);
  latest.current = now;
  const clock = useRef(0.13);
  useEffect(() => {
    if (!under || !w) return;
    let frame = 0;
    let last = 0;
    const paint = () => {
      const s = latest.current;
      const turns = drawnFrequency(s.l.wavelength) * clock.current;
      if (!s.waves) {
        // A line across each path at every crest on it. The light leaves both slits in step.
        if (s.l.count === 1) return;
        const g = pathsOf(s.apart, s.probe >= 0, s.area);
        [g.near, g.far].forEach((from, i) => {
          let d = "";
          const end = g.reach(from);
          if (g.wave >= 6)
            for (let at = (turns % 1) * g.wave; at < end; at += g.wave) {
              const [x, y] = [from.x + g.along.x * at, from.y + g.along.y * at];
              const [ax, ay] = [-g.along.y * 5, g.along.x * 5];
              d += `M${(x - ax).toFixed(1)} ${(y - ay).toFixed(1)}L${(x + ax).toFixed(1)} ${(y + ay).toFixed(1)}`;
            }
          crests.current[i]?.setAttribute("d", d);
        });
        return;
      }
      const [x0, x1] = [s.slim ? s.pad : 118, s.w - s.pad];
      // Each slit's own light at the probe, as an amplitude; the sum is shared among the slits.
      const each = s.l.on
        ? Math.sqrt(singleSlitIntensity(slitsOf(s.l), s.probe / Math.hypot(s.probe, s.l.distance)))
        : 0;
      const t = 2 * Math.PI * turns;
      const wave = (row: number, value: (phase: number) => number) => {
        // Where there is little room the name stands over its wave, not beside it.
        const mid = s.rowTop + s.rowH * (row + (s.slim ? 0.68 : 0.5));
        let d = "";
        for (let i = 0; i <= POINTS; i++) {
          const v = value((2 * Math.PI * SHOWN * i) / POINTS - t);
          d += `${i ? "L" : "M"}${(x0 + ((x1 - x0) * i) / POINTS).toFixed(1)} ${(mid - v * s.rowH * (s.slim ? 0.26 : 0.4)).toFixed(1)}`;
        }
        lines.current[row]?.setAttribute("d", d);
      };
      const late = 2 * Math.PI * s.apart;
      // A dot on each crest of the two, so it can be seen whether they come together.
      [0, late].forEach((behind, row) => {
        const mid = s.rowTop + s.rowH * (row + (s.slim ? 0.68 : 0.5));
        const high = mid - each * s.rowH * (s.slim ? 0.26 : 0.4);
        let d = "";
        if (each > 0.05 && (row === 0 || s.l.count > 1)) {
          const first = (((0.25 + turns + behind / (2 * Math.PI)) % 1) + 1) % 1;
          for (let n = first; n < SHOWN; n++)
            d += `M${(x0 + ((x1 - x0) * n) / SHOWN - 3).toFixed(1)} ${high.toFixed(1)}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`;
        }
        crests.current[row]?.setAttribute("d", d);
      });
      wave(0, (a) => each * Math.sin(a));
      wave(1, (a) => (s.l.count > 1 ? each * Math.sin(a - late) : 0));
      wave(2, (a) => {
        // Hundreds of a grating's lines: what is left of them all is what the meter reads.
        if (s.l.grating) return Math.sqrt(s.level) * Math.sin(a);
        let sum = 0;
        for (let n = 0; n < s.l.count; n++) sum += Math.sin(a - n * late);
        return (each * sum) / s.l.count;
      });
    };
    const tick = (now: number) => {
      if (last) clock.current += Math.min(0.05, (now - last) / 1000);
      last = now;
      paint();
      frame = requestAnimationFrame(tick);
    };
    paint();
    if (!props.paused && !props.still) frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [under, waves, w, h, l, probe, props.paused, props.still]);

  const set = (metres: number) => onProbe(Math.round(clamp(metres, -half, half) / step) * step);
  const follow = (clientX: number) => {
    const left = box.current?.getBoundingClientRect().left ?? 0;
    set(((clientX - left - pad) / (w - 2 * pad)) * 2 * half - half);
  };
  // Every millimetre, or on a grating's wide screen every centimetre; each fifth is long.
  const mark = half > 0.05 ? 10 : 1;
  const named = mark === 1 ? 5 : slim ? 100 : 50;
  const marks = Math.round((half * 1e3) / mark);
  const ticks = Array.from({ length: 2 * marks + 1 }, (_, i) => (i - marks) * mark);
  const scale = top + stripH;
  /** Close to two slits: the ways out of them to the meter, side by side because it is so far off. */
  function Paths() {
    const g = pathsOf(apart, probe >= 0, area);
    const line = (from: { x: number; y: number }, by: number) =>
      `M${from.x.toFixed(1)} ${from.y.toFixed(1)}l${(g.along.x * by).toFixed(1)} ${(g.along.y * by).toFixed(1)}`;
    const foot = [g.far.x + g.along.x * g.extra, g.far.y + g.along.y * g.extra];
    const nm = (apart * l.wavelength * 1e9).toFixed(0);
    const [a, b] = [Math.min(g.near.y, g.far.y), Math.max(g.near.y, g.far.y)];
    return (
      <g data-paths="">
        {l.count > 1 && (
          <>
            <path
              className="ls-in-slide"
              d={`M${area.x} ${a - 18}V${a - 3}M${area.x} ${a + 3}V${b - 3}M${area.x} ${b + 3}V${b + 18}`}
            />
            <text className="ls-in-path" x={area.x - 20} y={g.mid + 5}>
              d
            </text>
            {[g.near, g.far].map((from, i) => (
              <g key={i}>
                <path className="ls-in-ray" d={line(from, g.reach(from))} />
                <path ref={(el) => void (crests.current[i] = el)} className="ls-in-front" />
              </g>
            ))}
            {g.extra > 1 && (
              <>
                <path
                  className="ls-in-square"
                  d={`M${g.near.x} ${g.near.y.toFixed(1)}L${foot[0]!.toFixed(1)} ${foot[1]!.toFixed(1)}`}
                />
                <path className="ls-in-extra" d={line(g.far, g.extra)} />
              </>
            )}
            {!slim && (
              <text x={w - pad} y={probe >= 0 ? area.y + area.h - 2 : area.y + 8} textAnchor="end">
                {words.angle}
              </text>
            )}
          </>
        )}
        <text
          className={l.count > 1 ? "ls-in-extra-name" : "ls-in-path"}
          x={pad}
          y={base - 8}
          data-path
        >
          {l.count === 1 ? words.alone : words.extra(apart.toFixed(2), nm, slim)}
        </text>
      </g>
    );
  }
  return (
    <div
      ref={box}
      className="ls-in"
      style={{ "--ls-light": lightInk(l) } as React.CSSProperties}
      onPointerDown={(e) => {
        if (
          e.button !== 0 ||
          e.clientY - e.currentTarget.getBoundingClientRect().top > scale + foot
        )
          return;
        e.currentTarget.setPointerCapture(e.pointerId);
        follow(e.clientX);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) follow(e.clientX);
      }}
    >
      {w > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} aria-hidden>
          <text className="ls-in-title" x={pad} y={26}>
            {words.title[short]}
          </text>
          <rect className="ls-in-dark" x={pad} y={top} width={w - 2 * pad} height={stripH} />
          {picture && (
            <image
              href={picture}
              x={pad}
              y={top}
              width={w - 2 * pad}
              height={stripH}
              preserveAspectRatio="none"
            />
          )}
          <path
            className="ls-in-ticks"
            d={ticks
              .map((m) => `M${x(m / 1e3).toFixed(1)} ${scale}v${m % (5 * mark) === 0 ? 10 : 5}`)
              .join("")}
          />
          {ticks
            .filter((m) => m % named === 0)
            .map((m) => (
              <text key={m} className="ls-in-number" x={x(m / 1e3)} y={scale + 24}>
                {`${m}`.replace("-", "−")}
              </text>
            ))}
          {/* On the side the meter is not. */}
          <text
            className="ls-in-unit"
            x={probe > half / 4 ? pad : w - pad}
            y={scale + 42}
            style={{ textAnchor: probe > half / 4 ? "start" : "end" }}
          >
            {words.mm[short]}
          </text>
          <path className="ls-in-probe" d={`M${x(probe).toFixed(1)} ${top - 6}V${scale + 34}`} />
          {waves && (
            <>
              {[words.one, words.next, words.sum].map((word, row) =>
                row > 0 && l.count === 1 ? null : (
                  <g key={word} data-row={row}>
                    <text
                      className="ls-in-row"
                      x={pad}
                      y={rowTop + rowH * (row + (slim ? 0.28 : 0.5)) + 4}
                    >
                      {word}
                    </text>
                    <path
                      ref={(el) => void (lines.current[row] = el)}
                      className="ls-in-wave"
                      data-sum={row === 2 ? "" : undefined}
                    />
                    {row < 2 && (
                      <path
                        ref={(el) => void (crests.current[row] = el)}
                        className="ls-in-crests"
                      />
                    )}
                  </g>
                ),
              )}
              <text className="ls-in-path" x={pad} y={base - 8} data-path>
                {l.count === 1 ? words.alone : words.path(apart.toFixed(2), slim)}
              </text>
            </>
          )}
          {paths && !waves && Paths()}
        </svg>
      )}
      <div
        className="ls-in-grip"
        role="slider"
        tabIndex={0}
        aria-label={words.probe}
        aria-valuemin={-half * 1e3}
        aria-valuemax={half * 1e3}
        aria-valuenow={Number(mm.toFixed(1))}
        aria-valuetext={words.probeValue(mm.toFixed(1), (level * 100).toFixed(0))}
        style={{ left: x(probe), top: scale + 32 }}
        onKeyDown={(e) => {
          const by = step * (e.shiftKey ? 10 : 1);
          if (e.key === "ArrowRight" || e.key === "ArrowUp") set(probe + by);
          else if (e.key === "ArrowLeft" || e.key === "ArrowDown") set(probe - by);
          else if (e.key === "Home") set(-half);
          else if (e.key === "End") set(half);
          else return;
          e.preventDefault();
        }}
      >
        <span>{(level * 100).toFixed(0)}%</span>
      </div>
    </div>
  );
}
