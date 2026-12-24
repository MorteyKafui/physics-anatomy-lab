"use client";

/**
 * The resonance tube, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/resonance-tube/build.mjs, made to move by the model in @pa/physics. The static parts are
 * the audited drawing (art.ts); this layer draws the parts that change straight into it: the water
 * in the tube, the reservoir and its hose and boss head, the fork's prongs, the thermometer's
 * thread, and the layers that show the hidden physics (the air column's standing wave, the air
 * itself, its nodes and antinodes, and the end correction). With its bottom open, the water, the
 * reservoir and the long glass are put away, and three sliding lengths of glass take their place.
 *
 * It is controlled: the screen owns the air column, the fork and the temperature, and this layer
 * reports what the visitor does to the drawing (drags the water up or down, strikes the fork).
 */
import {
  endCorrection,
  FORK_TAU,
  forkAmplitude,
  loudness,
  standingWave,
  waveShape,
  type ResonanceTube,
} from "@pa/physics";
import { useEffect, useRef, type CSSProperties } from "react";

import {
  iso,
  pathOf,
  translateAlong,
  type Flat,
  type Point3,
  type Projection,
} from "../sonometer/project";
import { RESONANCE_TUBE_FORKS, RESONANCE_TUBE_LAYOUT as L, RESONANCE_TUBE_SVG } from "./art";

export interface ResonanceTubeLayers {
  /** The standing wave's envelope: how far the air moves at each depth. */
  readonly wave: boolean;
  /** The air itself, as rows of particles moved up and down by the wave. */
  readonly air: boolean;
  /** Displacement nodes (N) and antinodes (A). */
  readonly nodes: boolean;
  /** The end correction: the antinode a little above the mouth. */
  readonly endCorrection: boolean;
  /** Letter each part, as in the legend. */
  readonly labels: boolean;
}

export interface ResonanceTubeFigureProps {
  /** Open at the bottom too: a tube of sliding glass with no water. */
  readonly open?: boolean;
  /** The air column, mouth to water, m. */
  readonly airColumn: number;
  /** The fork's frequency, Hz. The fork drawn is the school fork nearest to it. */
  readonly fork: number;
  /** The air's temperature, °C. */
  readonly temperatureC: number;
  /** Seconds of the air's time per real second: 1, 1/100 or 1/1000. */
  readonly rate: number;
  readonly paused: boolean;
  readonly layers: ResonanceTubeLayers;
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  /** The letter of each legend group, for the labels layer. */
  readonly letters: Readonly<Record<string, string>>;
  /** Goes up by one for each strike of the fork. */
  readonly strikes: number;
  /** Draw one still frame, never moving (reduced motion). */
  readonly still: boolean;
  /** What the keys and the pointer do, for a screen reader. */
  readonly label: string;
  /** The value a screen reader hears for the slider: "L = 16.2 cm". */
  readonly valueText: string;
  readonly onAirColumn: (metres: number) => void;
  readonly onStrike: () => void;
  /** Opens with the fork already ringing (silently), so the air is moving from the first look. */
  readonly ringing?: boolean;
  /** Told each frame as it is drawn, for a second view of the same moment (inside.tsx). */
  readonly onFrame?: (frame: TubeFrame) => void;
}

/** One moment on the bench: where the water is, the air's clock and when the fork was struck. */
export interface TubeFrame {
  /** Mouth to water as drawn, on its way to where it is set, m. */
  readonly airColumn: number;
  /** The air's clock, and when on it the fork was last struck, s. */
  readonly clock: number;
  readonly struck: number;
}

/** The figure's tube, as the model takes it, at a temperature. */
export const RESONANCE_TUBE_SETUP = {
  /** Length of the glass tube, m. */
  length: L.length,
  /** Internal radius, m. */
  radius: L.radius,
  /** The air columns the reservoir can make, m (mouth to water). */
  reach: L.range,
  /** The same for the sliding tube, open at both ends: three lengths of 30 cm. */
  openReach: [0.3, 0.86],
  /** Where the water stands when the figure opens: the 512 Hz fork's first resonance at 28 °C. */
  start: L.start,
  /** How long a struck fork rings, s. */
  tau: FORK_TAU,
} as const;

export const tubeAt = (temperatureC: number, open = false): ResonanceTube => ({
  length: L.length,
  radius: L.radius,
  temperatureC,
  open,
});
/** The shortest and longest the air column can be, m. */
export const reachOf = (open?: boolean): readonly [number, number] =>
  open ? RESONANCE_TUBE_SETUP.openReach : RESONANCE_TUBE_SETUP.reach;

const P = L.P as unknown as Projection;
const at3 = (p: Point3): Flat => iso(p, P);
/** The most rows of air drawn in the tube. */
const ROWS = 30;
const FRAME_MS = 1000 / 30 - 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const levelOf = (l: number) => L.zMouth - l * 100 * L.U;
const tipOf = (l: number) => levelOf(l) - L.resWater;
const [TX, TY] = L.tube;
const f1 = (v: number) => v.toFixed(1);
/** How far one world unit up rises on the drawing, in its own units. */
const RISE = at3([0, 0, 0])[1] - at3([0, 0, 1])[1];

// Screen-right across the tube, in the vertical plane through its axis that faces the viewer.
const ACROSS = (() => {
  const n = Math.hypot(L.V[0], L.V[1]);
  return [L.V[1] / n, -L.V[0] / n] as const;
})();
const inPlane = (w: number, z: number): Flat => at3([TX + ACROSS[0] * w, TY + ACROSS[1] * w, z]);

/** The forks as drawn: the school set. */
const DRAWN = Object.keys(RESONANCE_TUBE_FORKS).map(Number);
/** The drawn fork nearest in note: a visitor may type a note no school fork has. */
const nearest = (f: number) =>
  DRAWN.reduce((a, b) => (Math.abs(b - f) < Math.abs(a - f) ? b : a), DRAWN[0] ?? f);

/** A ring round the tube's axis at height z, as path data. */
function ring(r: number, z: number, steps = 48): string {
  const pts: Flat[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    pts.push(at3([TX + r * Math.cos(a), TY + r * Math.sin(a), z]));
  }
  return pathOf(pts, true);
}

/** The outline of an upright cylinder round the tube's axis, z0 to z1, as path data. */
function column(r: number, z0: number, z1: number, steps = 48): string {
  const top: Flat[] = [];
  const bottom: Flat[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    top.push(at3([TX + r * Math.cos(a), TY + r * Math.sin(a), z1]));
    bottom.push(at3([TX + r * Math.cos(a), TY + r * Math.sin(a), z0]));
  }
  // The silhouette: the top ellipse's far half, down a side, the bottom ellipse's near half, up.
  let left = 0;
  let right = 0;
  top.forEach(([x], i) => {
    if (x < top[left]![0]) left = i;
    if (x > top[right]![0]) right = i;
  });
  const walk = (from: number, to: number, dir: 1 | -1) => {
    const out: number[] = [];
    for (let i = from; ; i = (i + dir + steps) % steps) {
      out.push(i);
      if (i === to) return out;
    }
  };
  const yAt = (idx: number[]) => idx.reduce((s, i) => s + top[i]![1], 0) / idx.length;
  const a = walk(left, right, 1);
  const b = walk(left, right, -1);
  const far = yAt(a) < yAt(b) ? a : b;
  const near = far === a ? b : a;
  const pts = [...far.map((i) => top[i]!), ...[...near].reverse().map((i) => bottom[i]!)];
  return pathOf(pts, true);
}

/**
 * The sliding tube, open at both ends: the top length fixed in the clamps, and two more round it that
 * slide down, the lowest twice as far as the middle one. Each has a rubber ring at its top.
 */
const PIECE = 0.3;
function slidingGlass(l: number) {
  const more = l - PIECE;
  const outer = L.rIn + 0.8;
  let [glass, edges] = ["", ""];
  [0, more / 2, more].forEach((down, i) => {
    const r = outer + i * 0.55;
    const [z0, z1] = [levelOf(PIECE + down), levelOf(down)];
    glass += `<path class="rt-glass" d="${column(r, z0, z1)}"/>`;
    if (!i) glass += `<path class="rt-bore" d="${column(L.rIn, z0, z1)}"/>`;
    edges +=
      `<path class="iso-line rt-glass-edge" data-tone="mid" d="${column(r, z0, z1)}"/>` +
      `<path class="iso-line" data-tone="mid" d="${ring(r, z1)}"/>` +
      `<path class="iso-line" data-tone="lo" d="${ring(r, z0)}"/>`;
    if (i) edges += `<path class="rt-band" d="${column(r + 0.5, z1 - 2.4, z1)}"/>`;
  });
  return { glass, edges };
}

/** The moving state of one figure, kept out of React so a frame costs no render. */
interface Live {
  l: number;
  clock: number;
  /** Real seconds, for the sound leaving the mouth. */
  shown: number;
  struck: number;
  frame: number;
  last: number;
  visible: boolean;
}

export function ResonanceTubeFigure(props: ResonanceTubeFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const live = useRef<Live>({
    l: props.airColumn,
    clock: 0,
    shown: 0,
    struck: props.ringing ? 0 : -1e9,
    frame: 0,
    last: 0,
    visible: false,
  });
  const kick = useRef<() => void>(() => {});
  const mercuryRef = useRef<(c: number) => void>(() => {});

  // ---------- once: find the live parts, then run ----------
  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    // The drawing arrives with this script, not in the page's HTML as well, so the offline pack
    // carries it once. It is generated by build.mjs from the kit (no user input reaches it).
    if (!host.querySelector("svg")) host.innerHTML = RESONANCE_TUBE_SVG;
    const svg = host.querySelector("svg");
    if (!svg) return;
    const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel);
    const water = q<SVGGElement>('[data-live="water"]');
    const wave = q<SVGGElement>('[data-live="wave"]');
    const sound = q<SVGGElement>('[data-live="sound"]');
    const fork = q<SVGGElement>('[data-live="fork"]');
    const mercury = q<SVGPathElement>('[data-live="mercury"]');
    const movers = [...svg.querySelectorAll<SVGGElement>('[data-move="reservoir"]')];
    const clipLo = q<SVGRectElement>("#rt-clip-lo rect");
    const clipHi = q<SVGRectElement>("#rt-clip-hi rect");
    const clipHose = q<SVGRectElement>("#rt-clip-hose rect");
    const ns = "http://www.w3.org/2000/svg";
    const overlay = document.createElementNS(ns, "g");
    overlay.setAttribute("class", "rt-overlay");
    overlay.setAttribute("aria-hidden", "true");
    svg.appendChild(overlay);
    // The sliding tube's edges, over the wave inside it.
    const near = document.createElementNS(ns, "g");
    near.setAttribute("class", "rt-near");
    wave?.after(near);
    const [moving, marked] = [0, 1].map(() => wave?.appendChild(document.createElementNS(ns, "g")));
    // The lines that change at every frame are made once, and only their shapes are set.
    const line = (group: Element | null | undefined, name: string, attrs = "") => {
      group?.insertAdjacentHTML("beforeend", `<path class="${name}" ${attrs}/>`);
      return group?.lastElementChild ?? undefined;
    };
    const lines = {
      blur: line(moving, "rt-blur"),
      env: line(moving, "iso-line rt-env", 'data-tone="lit"'),
      air: line(moving, "rt-air"),
      rings: [0, 1, 2, 3].map(() => line(sound, "iso-line rt-ring", 'data-tone="hi"')),
    };
    const shapes = new Map<Element, string>();
    const shape = (el: Element | undefined, d: string) => {
      if (!el || shapes.get(el) === d) return;
      shapes.set(el, d);
      el.setAttribute("d", d);
    };
    const S = live.current;
    const drawn = {
      water: "",
      marks: "",
      overlay: "",
      tip: Number.NaN,
      fork: -1,
      t: -1e9,
    };
    let prongs: SVGGElement[] = [];

    const drawFork = (note: number) => {
      const f = nearest(note);
      if (!fork || drawn.fork === f) return;
      fork.innerHTML = RESONANCE_TUBE_FORKS[String(f)] ?? "";
      drawn.fork = f;
      // The two prongs, so they can swing without a rebuild.
      prongs = [...fork.querySelectorAll<SVGGElement>(".iso-solid[data-lit]")];
      prongs.forEach((node, i) => node.setAttribute("data-prong", i === 0 ? "1" : "-1"));
    };

    const drawReservoir = (l: number) => {
      const tip = tipOf(l);
      if (Math.abs(tip - drawn.tip) <= 0.02) return;
      drawn.tip = tip;
      const dz = tip - L.resTip0;
      const shift = translateAlong(P, [0, 0, dz]);
      for (const node of movers) node.setAttribute("transform", shift);
      // The second rod shows below and above its boss head; the hose ends at the reservoir.
      const [rx, ry] = L.rod2;
      const boss = L.resBossZ + dz;
      const big = L.height + 4000;
      clipLo?.setAttribute("y", at3([rx, ry, boss - 6])[1].toFixed(2));
      clipHi?.setAttribute("y", (at3([rx, ry, boss + 6])[1] - big).toFixed(2));
      const [hx, hy] = L.reservoir;
      clipHose?.setAttribute("y", at3([hx, hy, tip + L.resTipLift])[1].toFixed(2));
    };

    let standsAt = "";
    const drawWater = (l: number) => {
      const z = levelOf(l);
      const isOpen = Boolean(latest.current.open);
      // Nothing here moves with the air, only when the length changes.
      const key = `${l} ${isOpen}`;
      if (key === standsAt) return;
      standsAt = key;
      svg.toggleAttribute("data-open", isOpen);
      if (isOpen) {
        const { glass, edges } = slidingGlass(l);
        if (glass !== drawn.water && water) {
          water.innerHTML = drawn.water = glass;
          near.innerHTML = edges;
        }
        return;
      }
      if (near.firstChild) near.innerHTML = "";
      const html = `<path class="rt-water" d="${column(L.rIn - 0.05, L.zBottom, z)}"/><path class="rt-water-top" d="${ring(L.rIn - 0.05, z)}"/><path class="iso-line" data-tone="hi" d="${ring(L.rIn - 0.05, z)}"/>`;
      if (html !== drawn.water && water) water.innerHTML = drawn.water = html;
    };

    const drawMercury = (c: number) => {
      const m = L.mercury;
      const top = L.mercury.z0 + (clamp(c, -10, 110) + 10) * m.perC;
      mercury?.setAttribute("d", pathOf([at3([m.x, m.y, m.bulb]), at3([m.x, m.y, top])]));
    };

    /** How loud the column sounds now, 0 to 1: its loudness times the struck fork's amplitude. */
    const level = () => {
      const p = latest.current;
      const tube = tubeAt(p.temperatureC, p.open);
      const steady = loudness(tube, S.l, p.fork) ?? 0;
      if (p.still) return S.struck > -1e8 ? steady : 0;
      return steady * (forkAmplitude(S.clock - S.struck, FORK_TAU) ?? 0);
    };

    const render = () => {
      const p = latest.current;
      const tube = tubeAt(p.temperatureC, p.open);
      const l = S.l;
      drawFork(p.fork);
      drawReservoir(l);
      drawWater(l);
      const amp = clamp(level(), 0, 1.0001);
      // At real time the air moves hundreds of times a second: drawn as a blur, still dots.
      const blur = p.rate >= 1 && !p.paused && !p.still;
      const phase = blur || p.still ? 0 : 2 * Math.PI * p.fork * S.clock;
      const e = endCorrection(tube) ?? 0;
      const zWater = levelOf(l);
      const sw = standingWave(tube, l, p.fork);
      const half = L.rIn - 1.1;
      let [blurred, edge, dots] = ["", "", ""];
      if (sw && p.layers.wave && amp > 0.02) {
        // The envelope: the air's largest displacement, from the water (or the antinode e past an
        // open bottom) up to the antinode e above the mouth, mirrored about the axis.
        const foot = p.open ? l + e : l;
        const steps = Math.max(24, Math.round((foot + e) * 100));
        const left: Flat[] = [];
        const right: Flat[] = [];
        for (let i = 0; i <= steps; i++) {
          const depth = clamp(foot - ((foot + e) * i) / steps, -e, foot);
          const s = Math.abs(waveShape(tube, l, p.fork, depth)?.displacement ?? 0);
          const z = L.zMouth - depth * 100 * L.U;
          left.push(inPlane(-half * s * amp, z));
          right.push(inPlane(half * s * amp, z));
        }
        blurred = pathOf([...left, ...right.slice().reverse()], true);
        edge = pathOf(left) + pathOf(right);
      }
      if (p.layers.air) {
        // Rows of air across the bore, each moved along the tube by the standing wave (drawn
        // enlarged: the real motion is a fraction of a millimetre).
        const swing = 2.6;
        const ringing = p.still
          ? S.struck > -1e8
            ? 1
            : 0
          : (forkAmplitude(S.clock - S.struck, FORK_TAU) ?? 0);
        // How loud the tube is does not depend on the row, so it is worked out once for them all.
        const loud = (loudness(tube, l, p.fork) ?? 0) * Math.cos(phase);
        // A long column's rows are further apart, so that it is no slower to draw than a short one.
        const tall = Math.max(0, L.zMouth - zWater);
        const apart = Math.max(5.2, tall / ROWS);
        const rows = Math.floor(tall / apart);
        for (let r = 0; r < rows; r++) {
          const z0 = zWater + apart / 2 + r * apart;
          const depth = (L.zMouth - z0) / (100 * L.U);
          const shape = waveShape(tube, l, p.fork, depth);
          const moved = blur || !shape ? 0 : shape.displacement * loud * ringing * swing;
          const z = clamp(z0 + moved, zWater + 0.6, L.zMouth - 0.4);
          for (const w of [-3.9, -1.95, 0, 1.95, 3.9]) {
            const [x, y] = inPlane(w, z);
            dots += `M${f1(x)} ${f1(y)}h0`;
          }
        }
      }
      // What stays put while the air moves, kept apart so a frame does not draw it again.
      let marks = "";
      if (sw && p.layers.nodes) {
        // Nodes and antinodes for this fork's wavelength, measured up from the water.
        for (const d of sw.nodes) {
          const [x, y] = inPlane(0, L.zMouth - d * 100 * L.U);
          marks += `<circle class="rt-node" cx="${f1(x)}" cy="${f1(y)}" r="1.6"/>`;
        }
        for (const d of sw.antinodes) {
          const [x, y] = inPlane(0, L.zMouth - d * 100 * L.U);
          marks += `<circle class="rt-antinode" cx="${f1(x)}" cy="${f1(y)}" r="2.4"/>`;
        }
        // Named once each: the lowest node (the water, where there is any) and the top antinode.
        const lowest = sw.nodes.at(-1);
        const [nx, ny] = inPlane(-L.rIn - 3, levelOf(lowest ?? l));
        marks += `<text class="rt-tag" data-side="left" x="${f1(nx)}" y="${f1(ny + 3)}">N</text>`;
        const top = sw.antinodes[0];
        if (top !== undefined) {
          const [ax, ay] = inPlane(-L.rIn - 3, L.zMouth - top * 100 * L.U);
          marks += `<text class="rt-tag" data-side="left" x="${f1(ax)}" y="${f1(ay + 3)}">A</text>`;
        }
      }
      if (p.layers.endCorrection) {
        // e: from the mouth up to where the antinode really is.
        const zA = L.zMouth + e * 100 * L.U;
        const a = inPlane(-L.rIn - 9, L.zMouth);
        const b = inPlane(-L.rIn - 9, zA);
        const tick = (pt: Flat) => `M${f1(pt[0] - 2)} ${f1(pt[1])}L${f1(pt[0] + 2)} ${f1(pt[1])}`;
        const [mx, my] = inPlane(0, zA);
        marks +=
          `<path class="iso-line rt-dim" data-tone="hi" d="${pathOf([a, b])}${tick(a)}${tick(b)}"/>` +
          `<path class="iso-line rt-dim" data-tone="hi" data-dotted="" d="${pathOf([inPlane(-L.rIn - 9, zA), inPlane(L.rIn + 1, zA)])}"/>` +
          `<circle class="rt-antinode" cx="${f1(mx)}" cy="${f1(my)}" r="2.4"/>` +
          `<text class="rt-tag" data-side="left" x="${f1(a[0] - 4)}" y="${f1((a[1] + b[1]) / 2 + 3)}">e = ${(e * 100).toFixed(1)} cm</text>`;
        if (p.open) {
          // And as far again past the open bottom.
          const [c, d] = [levelOf(l), levelOf(l + e)].map((z) => inPlane(-L.rIn - 9, z)) as [
            Flat,
            Flat,
          ];
          marks +=
            `<path class="iso-line rt-dim" data-tone="hi" d="${pathOf([c, d])}${tick(c)}${tick(d)}"/>` +
            `<text class="rt-tag" data-side="left" x="${f1(c[0] - 4)}" y="${f1((c[1] + d[1]) / 2 + 3)}">e</text>`;
        }
      }
      shape(lines.blur, blurred);
      shape(lines.env, edge);
      // One path of round dots, not a circle each: a frame then changes one part, not hundreds.
      shape(lines.air, dots);
      if (marks !== drawn.marks && marked) marked.innerHTML = drawn.marks = marks;
      // The prongs: they swing at the fork's frequency, seen only when time is slowed.
      const swing =
        blur || p.still
          ? 0
          : 0.9 * (forkAmplitude(S.clock - S.struck, FORK_TAU) ?? 0) * Math.sin(phase);
      for (const node of prongs)
        node.setAttribute(
          "transform",
          translateAlong(P, [0, 0, Number(node.dataset.prong) * swing]),
        );
      // Sound leaving the mouth: rings that spread and fade, as bright as the column is loud.
      const rings = ["", "", "", ""];
      if (!p.still && amp >= 0.01) {
        const [cx, cy] = at3([TX, TY, L.zMouth + e * 100 * L.U]);
        const span = 60;
        for (let i = 0; i < 4; i++) {
          const r = ((S.shown * 18 + i * (span / 4)) % span) + 8;
          const fade = amp * Math.pow(1 - (r - 8) / span, 1.4);
          if (fade < 0.01) continue;
          const pts: Flat[] = [];
          for (let j = 0; j <= 24; j++) {
            const a = Math.PI * 1.12 + (Math.PI * 0.76 * j) / 24;
            pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a) * 0.86]);
          }
          rings[i] = pathOf(pts);
          lines.rings[i]?.setAttribute("style", `opacity:${fade.toFixed(2)}`);
        }
      }
      rings.forEach((d, i) => shape(lines.rings[i], d));
      // Letters on the parts.
      let over = "";
      if (p.layers.labels) {
        const fixed = L.anchors as unknown as Record<string, Point3>;
        const [rx, ry] = L.reservoir;
        const anchors: Record<string, Point3> = {
          ...fixed,
          reservoir: [rx - 16, ry, tipOf(l) + 40],
          water: [TX, TY, zWater],
        };
        for (const [g, letter] of Object.entries(p.letters)) {
          const point = anchors[g];
          if (!point || (p.open && g === "reservoir")) continue;
          const [ax, ay] = at3(point);
          const tx = ax + (g === "reservoir" || g === "thermometer" || g === "stand" ? -22 : 22);
          over += `<path class="iso-line" data-tone="mid" d="M${f1(ax)} ${f1(ay)}L${f1(tx)} ${f1(ay)}"/><rect class="rt-letter-box" x="${f1(tx - 6)}" y="${f1(ay - 6)}" width="12" height="12"/><text class="rt-letter" x="${f1(tx)}" y="${f1(ay + 3.5)}">${letter}</text>`;
        }
      }
      if (over !== drawn.overlay) overlay.innerHTML = drawn.overlay = over;
      p.onFrame?.({ airColumn: l, clock: S.clock, struck: S.struck });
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
      S.l += (p.airColumn - S.l) * (1 - Math.exp(-dt / 0.25));
      if (Math.abs(p.airColumn - S.l) < 1e-5) S.l = p.airColumn;
      if (!p.paused) {
        S.clock += dt * p.rate;
        S.shown += dt;
      }
      render();
      const ringing = (forkAmplitude(S.clock - S.struck, FORK_TAU) ?? 0) > 0.004;
      const moving = S.l !== p.airColumn;
      S.frame = S.visible && (moving || (ringing && !p.paused)) ? requestAnimationFrame(tick) : 0;
    };
    const run = () => {
      const p = latest.current;
      if (p.still) {
        S.l = p.airColumn;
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
    // A touch on the reservoir or the tube moves the water; anywhere else it scrolls the page, so
    // a phone can still scroll past this tall figure.
    const grab = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (touch && event.touches.length === 1 && onHandle(touch.clientX)) event.preventDefault();
    };
    host.addEventListener("touchstart", grab, { passive: false });
    drawMercury(latest.current.temperatureC);
    render();
    mercuryRef.current = drawMercury;
    return () => {
      host.removeEventListener("touchstart", grab);
      observer.disconnect();
      cancelAnimationFrame(S.frame);
      S.frame = 0;
      overlay.remove();
      moving?.remove();
      marked?.remove();
      near.remove();
      for (const ring of lines.rings) ring?.remove();
    };
  }, []);

  // ---------- props that change the drawing ----------
  const { airColumn, fork, temperatureC, rate, paused, layers, still, letters, open } = props;
  useEffect(
    () => kick.current(),
    [airColumn, fork, temperatureC, rate, paused, layers, still, letters, open],
  );
  useEffect(() => mercuryRef.current(temperatureC), [temperatureC]);

  // A strike starts the fork from the pad.
  const strikes = useRef(props.strikes);
  useEffect(() => {
    if (props.strikes === strikes.current) return;
    strikes.current = props.strikes;
    const S = live.current;
    S.struck = S.clock;
    kick.current();
  }, [props.strikes]);

  // Choosing a legend entry picks its part out.
  useEffect(() => {
    const svg = stage.current?.querySelector("svg");
    if (!svg) return;
    if (props.pick) svg.setAttribute("data-pick", props.pick);
    else svg.removeAttribute("data-pick");
    const groups: Record<string, readonly string[]> = { fork: ["fork", "pad"] };
    const on = props.pick ? (groups[props.pick] ?? [props.pick]) : [];
    for (const el of svg.querySelectorAll<SVGGElement>(".rt-rig > .it"))
      el.toggleAttribute("data-on", on.includes(el.dataset.piece ?? ""));
  }, [props.pick]);

  // ---------- pointer and keys ----------
  const drag = useRef<{
    id: number;
    y: number;
    l: number;
    moved: boolean;
    fixed: boolean;
  } | null>(null);
  const [lo, hi] = reachOf(open);
  const set = (next: number) => props.onAirColumn(Math.round(clamp(next, lo, hi) * 1000) / 1000);
  /** Whether a point across the drawing is on the reservoir or the tube (their columns). */
  const onHandle = (clientX: number) => {
    const svg = stage.current?.querySelector("svg");
    if (!svg) return false;
    const box = svg.getBoundingClientRect();
    const scale = box.width / L.width;
    const near = (x: number, y: number, reach: number) =>
      Math.abs(clientX - (box.left + at3([x, y, 0])[0] * scale)) <= Math.max(14, reach * scale);
    return near(L.reservoir[0], L.reservoir[1], 26) || near(TX, TY, 16);
  };
  const perMetre = () => {
    const svg = stage.current?.querySelector("svg");
    if (!svg) return 1;
    const box = svg.getBoundingClientRect();
    return (box.height / L.height) * RISE * 100 * L.U;
  };

  return (
    <div
      ref={stage}
      className="iso-stage rt-stage"
      tabIndex={0}
      role="slider"
      aria-orientation="vertical"
      aria-label={props.label}
      aria-valuemin={Math.round(lo * 1000) / 10}
      aria-valuemax={Math.round(hi * 1000) / 10}
      aria-valuenow={Math.round(props.airColumn * 1000) / 10}
      aria-valuetext={props.valueText}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        // A touch away from the reservoir and the tube scrolls the page (see above), or strikes.
        const fixed = event.pointerType === "touch" && !onHandle(event.clientX);
        drag.current = {
          id: event.pointerId,
          y: event.clientY,
          l: props.airColumn,
          moved: false,
          fixed,
        };
        if (!fixed) event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const d = drag.current;
        if (!d || d.id !== event.pointerId) return;
        if (Math.abs(event.clientY - d.y) > 4) d.moved = true;
        // Dragging up raises the reservoir and the water with it: a shorter air column.
        if (d.moved && !d.fixed) set(d.l - (d.y - event.clientY) / perMetre());
      }}
      onPointerUp={(event) => {
        const d = drag.current;
        drag.current = null;
        if (d && d.id === event.pointerId && !d.moved) props.onStrike();
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 0.01 : 0.001;
        // Up raises the water (a shorter column), as the drawing shows it.
        if (event.key === "ArrowUp" || event.key === "ArrowRight") set(props.airColumn - step);
        else if (event.key === "ArrowDown" || event.key === "ArrowLeft")
          set(props.airColumn + step);
        else if (event.key === "PageUp") set(props.airColumn - 0.01);
        else if (event.key === "PageDown") set(props.airColumn + 0.01);
        else if (event.key === "Home") set(lo);
        else if (event.key === "End") set(hi);
        else if (event.key === " " || event.key === "Enter") props.onStrike();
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
