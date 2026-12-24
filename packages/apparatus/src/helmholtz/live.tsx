"use client";

/**
 * The Helmholtz resonator ("singing flask"), live (Simulations, ADR 0049): the Anatomy figure from
 * figures/helmholtz/build.mjs, made to move by the model in @pa/physics. The static parts are the
 * audited drawing (art.ts); this layer draws what changes straight into it: the water in the flask
 * and in the measuring cylinder, the plug of air in the neck, the bulb's air squeezed and
 * stretched, the loudspeaker's cone, the sound-level meter's needle, and the signal generator's
 * dial and display.
 *
 * It is controlled: the screen owns the water, the generator's frequency and the temperature, and
 * this layer reports what the visitor does to the drawing (drags across it to tune the generator,
 * presses the keys).
 */
import { helmholtz } from "@pa/physics";
import { useEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, type Flat, type Point3, type Projection } from "../sonometer/project";
import { HELMHOLTZ_LAYOUT as L, HELMHOLTZ_SVG } from "./art";
import { COVER_SVG } from "./art-cover";

export interface HelmholtzLayers {
  /** The bulb's air as a spring: tinted warm when squeezed, cool when stretched. */
  readonly spring: boolean;
  /** The plug of air in the neck, moving in and out (enlarged). */
  readonly plug: boolean;
  /** Letter each part, as in the legend. */
  readonly labels: boolean;
}

export interface HelmholtzFigureProps {
  /** Water poured into the flask, cm³. */
  readonly water: number;
  /** The signal generator's frequency, Hz. */
  readonly frequency: number;
  /** The room's temperature, °C. */
  readonly temperatureC: number;
  /** A cloth covers the flask, and the water left over has been taken away: nothing shows how much. */
  readonly covered?: boolean;
  /** Seconds of the air's time per real second: 1, 1/100 or 1/1000. */
  readonly rate: number;
  readonly paused: boolean;
  readonly layers: HelmholtzLayers;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  /** The letter of each legend group, for the labels layer. */
  readonly letters: Readonly<Record<string, string>>;
  /** Draw one still frame, never moving (reduced motion). */
  readonly still: boolean;
  /** What the keys and the pointer do, for a screen reader. */
  readonly label: string;
  /** The value a screen reader hears for the slider. */
  readonly valueText: string;
  readonly onFrequency: (hz: number) => void;
  readonly onWater: (cm3: number) => void;
  /** Space or Enter on the apparatus: sound the generator. */
  readonly onPlay: () => void;
}

/** The figure's flask and bench, as the model takes them. */
export const HELMHOLTZ_SETUP = {
  flask: helmholtz.ROUND_BOTTOM_FLASK,
  /** The generator's range, Hz. */
  range: L.fRange,
  /** The most water the flask is given, cm³ (the measuring cylinder holds `supply`). */
  waterMax: L.waterMax,
  supply: L.supply,
  /** Water in the flask when the figure opens, cm³, and the room's temperature, °C. */
  water: L.water0,
  room: L.roomC,
  /** The loudspeaker's sound pressure at the mouth, Pa. */
  drive: L.drive,
} as const;

const P = L.P as unknown as Projection;
const at3 = (p: Point3): Flat => iso(p, P);
const FRAME_MS = 1000 / 30 - 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const f1 = (v: number) => v.toFixed(1);
const FLASK = helmholtz.ROUND_BOTTOM_FLASK;
const stateOf = (water: number, temperatureC: number) => ({
  waterVolume: water * 1e-6,
  temperatureC,
});

/** The convex hull of points on the drawing (monotone chain), as closed path data. */
function hull(points: Flat[]): string {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pathOf(pts, true);
  const cross = (o: Flat, a: Flat, b: Flat) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Flat[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower.at(-2)!, lower.at(-1)!, p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Flat[] = [];
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(upper.at(-2)!, upper.at(-1)!, p) <= 0) upper.pop();
    upper.push(p);
  }
  return pathOf([...lower.slice(0, -1), ...upper.slice(0, -1)], true);
}

const ring = (cx: number, cy: number, r: number, z: number, steps = 48): Flat[] => {
  const out: Flat[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    out.push(at3([cx + r * Math.cos(a), cy + r * Math.sin(a), z]));
  }
  return out;
};

/** Water in a vessel of horizontal circles r(z) from z0 to its surface z1: its body and surface. */
function waterSvg(cx: number, cy: number, radius: (z: number) => number, z0: number, z1: number) {
  if (!(z1 - z0 > 0.3)) return "";
  const points: Flat[] = [];
  const slices = 18;
  for (let i = 0; i <= slices; i++) {
    const z = z0 + ((z1 - z0) * i) / slices;
    points.push(...ring(cx, cy, Math.max(0.01, radius(z)), z, 40));
  }
  const top = pathOf(ring(cx, cy, Math.max(0.01, radius(z1)), z1, 48), true);
  return `<g class="hz-water"><path class="iso-fill" d="${hull(points)}"/><path class="iso-top" d="${top}"/></g>`;
}

const sphereR = (z: number) => Math.sqrt(Math.max(0, L.ri * L.ri - (z - L.zc) * (z - L.zc)));

/** The moving state of one figure, kept out of React so a frame costs no render. */
interface Live {
  water: number;
  f: number;
  clock: number;
  shownLoud: number;
  frame: number;
  last: number;
  visible: boolean;
}

export function HelmholtzFigure(props: HelmholtzFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const live = useRef<Live>({
    water: props.water,
    f: props.frequency,
    clock: 0,
    shownLoud: -1,
    frame: 0,
    last: 0,
    visible: false,
  });
  const kick = useRef<() => void>(() => {});

  // ---------- once: find the live parts, then run ----------
  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    // The drawing arrives with this script, not in the page's HTML as well, so the offline pack
    // carries it once. It is generated by build.mjs from the kit (no user input reaches it).
    if (!host.querySelector("svg")) host.innerHTML = HELMHOLTZ_SVG;
    const svg = host.querySelector("svg");
    if (!svg) return;
    const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);
    const waterEl = q<SVGGElement>("[data-water]");
    const cylEl = q<SVGGElement>("[data-cylwater]");
    const plugEl = q<SVGGElement>("[data-plug]");
    const tintEl = q<SVGCircleElement>("[data-tint]");
    const coneEl = q<SVGGElement>("[data-cone]");
    const needleEl = q<SVGPathElement>("[data-needle]");
    const pointerEl = q<SVGGElement>("[data-pointer]");
    const digitsEl = q<SVGTextElement>("[data-digits]");
    const plugLayer = plugEl?.closest<SVGGElement>(".hz-layer") ?? null;
    const tintLayer = tintEl?.closest<SVGGElement>(".hz-layer") ?? null;
    const ns = "http://www.w3.org/2000/svg";
    const overlay = document.createElementNS(ns, "g");
    overlay.setAttribute("class", "hz-overlay");
    overlay.setAttribute("aria-hidden", "true");
    svg.appendChild(overlay);
    const S = live.current;
    const drawn = { water: Number.NaN, overlay: "", digits: "" };
    // The cloth goes just over the glass of the bulb, under the clamp and the neck.
    const cover = document.createElementNS(ns, "g");
    cover.setAttribute("class", "it");
    cover.setAttribute("data-piece", "flask");
    cover.setAttribute("data-cover", "");
    cover.innerHTML = COVER_SVG;
    q(".hz-bulb")?.closest(".it")?.after(cover);

    const drawWater = (water: number) => {
      const { covered } = latest.current;
      const shown = covered ? -1 : water;
      if (Math.abs(shown - drawn.water) < 0.2) return;
      drawn.water = shown;
      const depth = helmholtz.waterDepth(FLASK, water * 1e-6) ?? 0;
      if (waterEl)
        waterEl.innerHTML = waterSvg(
          L.fa[0],
          L.fa[1],
          (z) => sphereR(z) - 0.3,
          L.zBottom + 0.02,
          L.zBottom + depth * 1000,
        );
      const left = covered ? 0 : Math.max(0, L.supply - water);
      const c = L.cyl;
      if (cylEl)
        cylEl.innerHTML = waterSvg(
          c.at[0],
          c.at[1],
          () => c.rIn - 0.2,
          c.floor,
          c.floor + Math.max(0.4, left * c.ml),
        );
    };

    const render = () => {
      const p = latest.current;
      const st = stateOf(S.water, p.temperatureC);
      drawWater(S.water);
      host.toggleAttribute("data-covered", Boolean(p.covered));
      const f0 = helmholtz.resonantFrequency(FLASK, st) ?? 1;
      const loud = helmholtz.loudness(FLASK, st, S.f) ?? 0;
      // The air's motion, in the model's own time: at real time it is far too fast to see, so the
      // plug is drawn at rest and the bulb shows how hard its air is worked.
      const blur = p.rate >= 1 && !p.paused && !p.still;
      const t = p.still ? 0.15 / S.f : S.clock;
      const plug = helmholtz.plugState(FLASK, st, {
        frequency: S.f,
        drivePressure: L.drive,
        time: t,
      });
      const peak = helmholtz.plugState(FLASK, st, {
        frequency: f0,
        drivePressure: L.drive,
        time: 0,
      });
      if (plug && peak) {
        // Into the bulb is down; drawn enlarged, 11 units at resonance.
        const shift = blur ? 0 : -11 * (plug.displacement / peak.displacementAmplitude);
        plugEl?.setAttribute(
          "transform",
          `translate(${(L.plugUp[0] * shift).toFixed(2)} ${(L.plugUp[1] * shift).toFixed(2)})`,
        );
        const share = blur
          ? plug.pressureAmplitude / peak.pressureAmplitude
          : plug.bulbPressure / peak.pressureAmplitude;
        if (tintEl) {
          tintEl.style.opacity = (0.62 * Math.abs(share)).toFixed(3);
          tintEl.dataset.sign = share >= 0 ? "squeezed" : "stretched";
        }
        // The cone moves with the generator's drive, in phase with its push.
        const cone = blur ? 0 : 1.4 * Math.cos(2 * Math.PI * S.f * t);
        coneEl?.setAttribute(
          "transform",
          `translate(${(L.coneAxis[0] * cone).toFixed(2)} ${(L.coneAxis[1] * cone).toFixed(2)})`,
        );
      }
      if (plugLayer) plugLayer.style.display = p.layers.plug ? "" : "none";
      if (tintLayer) tintLayer.style.display = p.layers.spring ? "" : "none";
      // The meter's needle reads the loudness in decibels, −30 dB to the peak.
      const db = clamp(20 * Math.log10(Math.max(loud, 1e-6)), -30, 0);
      const want = (db + 30) / 30;
      S.shownLoud = S.shownLoud < 0 || p.still ? want : S.shownLoud;
      needleEl?.setAttribute("transform", `rotate(${(-45 + 90 * S.shownLoud).toFixed(2)} 0 8)`);
      // The dial reads 0 to 10 over 270°, on the ×100 range.
      pointerEl?.setAttribute("transform", `rotate(${(-135 + 27 * (S.f / 100)).toFixed(2)})`);
      const digits = S.f.toFixed(1);
      if (digitsEl && digits !== drawn.digits) digitsEl.textContent = drawn.digits = digits;
      // Letters on the parts.
      let over = "";
      if (p.layers.labels) {
        const anchors = L.anchors as unknown as Record<string, Point3>;
        for (const [g, letter] of Object.entries(p.letters)) {
          const point = anchors[g];
          if (!point) continue;
          const [ax, ay] = at3(point);
          const ty = ay - 22;
          over += `<path class="iso-line" data-tone="mid" d="M${f1(ax)} ${f1(ay)}L${f1(ax)} ${f1(ty + 6)}"/><rect class="hz-letter-box" x="${f1(ax - 6)}" y="${f1(ty - 6)}" width="12" height="12"/><text class="hz-letter" x="${f1(ax)}" y="${f1(ty + 3.5)}">${letter}</text>`;
        }
      }
      if (over !== drawn.overlay) overlay.innerHTML = drawn.overlay = over;
      return want;
    };

    // ---------- the loop ----------
    const tick = (now: number) => {
      const p = latest.current;
      if (S.last && now - S.last < FRAME_MS) {
        S.frame = requestAnimationFrame(tick);
        return;
      }
      const dt = S.last ? Math.min((now - S.last) / 1000, 1 / 15) : 1 / 30;
      S.last = now;
      const ease = (from: number, to: number, tau: number) => {
        const next = from + (to - from) * (1 - Math.exp(-dt / tau));
        return Math.abs(to - next) < 1e-3 * Math.max(1, Math.abs(to)) ? to : next;
      };
      S.water = ease(S.water, p.water, 0.5);
      S.f = ease(S.f, p.frequency, 0.2);
      if (!p.paused) S.clock += dt * p.rate;
      const want = render();
      S.shownLoud = ease(S.shownLoud, want, 0.25);
      const settling = S.water !== p.water || S.f !== p.frequency || S.shownLoud !== want;
      // The generator is always on: the air keeps moving while time runs and the figure is seen.
      const moving = !p.paused && p.rate < 1;
      S.frame = S.visible && (settling || moving) ? requestAnimationFrame(tick) : 0;
    };
    const run = () => {
      const p = latest.current;
      if (p.still) {
        S.water = p.water;
        S.f = p.frequency;
        S.shownLoud = -1;
        render();
        return;
      }
      if (!S.frame && S.visible) {
        S.last = 0;
        S.frame = requestAnimationFrame(tick);
      } else if (!S.visible) render();
    };
    kick.current = run;

    const observer = new IntersectionObserver(
      (entries) => {
        S.visible = Boolean(entries.at(-1)?.isIntersecting);
        if (S.visible) run();
      },
      { rootMargin: "120px 0px" },
    );
    observer.observe(host);
    render();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(S.frame);
      S.frame = 0;
      overlay.remove();
      cover.remove();
    };
  }, []);

  // ---------- props that change the drawing ----------
  const { water, frequency, temperatureC, covered, rate, paused, layers, still, letters } = props;
  useEffect(
    () => kick.current(),
    [water, frequency, temperatureC, covered, rate, paused, layers, still, letters],
  );

  // Choosing a legend entry picks its part out.
  useEffect(() => {
    const svg = stage.current?.querySelector("svg");
    if (!svg) return;
    if (props.pick) svg.setAttribute("data-pick", props.pick);
    else svg.removeAttribute("data-pick");
    for (const el of svg.querySelectorAll<SVGGElement>(".hz-rig > .it"))
      el.toggleAttribute("data-on", el.dataset.piece === props.pick);
  }, [props.pick]);

  // ---------- pointer and keys ----------
  // Dragging across the bench tunes the generator: only the pointer's movement across the screen
  // counts, so a wobble up or down does not jitter the note.
  const drag = useRef<{ id: number; x: number; f: number } | null>(null);
  const [lo, hi] = HELMHOLTZ_SETUP.range;
  const setF = (next: number) => props.onFrequency(Math.round(clamp(next, lo, hi) * 10) / 10);
  const setWater = (next: number) =>
    props.onWater(Math.round(clamp(next, 0, HELMHOLTZ_SETUP.waterMax)));

  return (
    <div
      ref={stage}
      className="iso-stage hz-stage"
      tabIndex={0}
      role="slider"
      aria-label={props.label}
      aria-valuemin={lo}
      aria-valuemax={hi}
      aria-valuenow={Math.round(props.frequency * 10) / 10}
      aria-valuetext={props.valueText}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        drag.current = { id: event.pointerId, x: event.clientX, f: props.frequency };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const d = drag.current;
        if (!d || d.id !== event.pointerId) return;
        const width = stage.current?.getBoundingClientRect().width ?? 1;
        setF(d.f + ((event.clientX - d.x) / width) * (hi - lo));
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onKeyDown={(event) => {
        const big = event.shiftKey ? 10 : 1;
        if (event.key === "ArrowRight") setF(props.frequency + big);
        else if (event.key === "ArrowLeft") setF(props.frequency - big);
        else if (event.key === "PageUp") setF(props.frequency + 10);
        else if (event.key === "PageDown") setF(props.frequency - 10);
        else if (event.key === "Home") setF(lo);
        else if (event.key === "End") setF(hi);
        else if (event.key === "ArrowUp") setWater(props.water + 5 * big);
        else if (event.key === "ArrowDown") setWater(props.water - 5 * big);
        else if (event.key === " " || event.key === "Enter") props.onPlay();
        else return;
        event.preventDefault();
      }}
      // The drawing is put in on mount (see above): sized from the start, so nothing moves.
      style={
        { aspectRatio: `${L.width} / ${L.height}`, "--iso-ar": L.width / L.height } as CSSProperties
      }
    />
  );
}
