"use client";

/**
 * Two gliders on an air track, live (Simulations, ADRs 0049 and 0068): the Anatomy figure from
 * figures/collisions/build.mjs, answering the model in @pa/physics. The static parts are the audited
 * drawing (art.ts); this layer draws what moves or changes: the gliders with their loads and
 * bumpers, the marks they leave every fifth of a second, and the arrows.
 *
 * It is controlled: the screen owns the set-up and the clock, and this reports what the visitor does
 * to the drawing (pulls a glider's arrow to set its speed, lets them go).
 */
import type { GliderRun } from "@pa/physics";
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { COLLISION_LAYOUT as L, COLLISION_SVG } from "./art";

/** The bench, m: a glider from bumper to bumper, one bumper, where the two start, and a mark, s. */
export const COLLISION_SETUP = {
  long: 2,
  glider: 0.16,
  bumper: 0.02,
  places: [0.35, 1.15],
  every: 0.2,
} as const;
export type Bumper = "spring" | "rubber" | "velcro";

export interface CollisionFigureProps {
  readonly run: GliderRun;
  /** The speeds they are let go with, m/s to the right. */
  readonly speeds: readonly [number, number];
  /** Their masses, kg, and how many 100 g slabs each carries. */
  readonly masses: readonly [number, number];
  readonly slabs: readonly [number, number];
  readonly bumper: Bumper;
  /** Seconds since they were let go, or null while they are held. */
  readonly time: () => number | null;
  /** Calls back at every frame, and gives back how to stop. */
  readonly hear: (draw: () => void) => () => void;
  readonly layers: {
    readonly marks: boolean;
    readonly speeds: boolean;
    readonly momenta: boolean;
    readonly labels: boolean;
  };
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** Each glider's handle: its name, and its speed in words. */
  readonly names: readonly [string, string];
  readonly words: readonly [string, string];
  readonly limits: readonly [readonly [number, number], readonly [number, number]];
  readonly onSpeed: (glider: 0 | 1, speed: number) => void;
  readonly onRelease: () => void;
}

const P = L.P as unknown as Projection;
const f1 = (v: number) => v.toFixed(1);
const SIDES = ["left", "right"] as const;
/** How long an arrow is drawn, m along the track for each m/s, and for each kg m/s. */
const [PER_SPEED, PER_MOMENTUM] = [0.4, 0.8];
/** Along the track in m, across it toward the viewer, and up, in units of 5 mm. */
const at = (s: number, x: number, z: number): Flat =>
  iso([x, -(L.track.u0 + s * L.perMetre), z], P);
const quad = (points: Flat[]) => pathOf(points, true);

/** The three sides of a box that are seen: its left end, its front and its top. */
const box = (
  [s0, s1]: readonly [number, number],
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  cls: string,
) =>
  `<path class="${cls}" data-side="end" d="${quad([at(s0, x0, z0), at(s0, x1, z0), at(s0, x1, z1), at(s0, x0, z1)])}"/>` +
  `<path class="${cls}" data-side="front" d="${quad([at(s0, x1, z0), at(s1, x1, z0), at(s1, x1, z1), at(s0, x1, z1)])}"/>` +
  `<path class="${cls}" data-side="top" d="${quad([at(s0, x0, z1), at(s1, x0, z1), at(s1, x1, z1), at(s0, x1, z1)])}"/>`;

/** The top of what a glider carries, and one slab's height. */
const [DECK, SLAB] = [40, 3.6];

/** A bumper on one end of a glider: side is -1 for its left end and 1 for its right. */
function bumperAt(side: -1 | 1, kind: Bumper): string {
  const { glider, bumper } = COLLISION_SETUP;
  const [near, far] = [side * (glider / 2 - bumper), (side * glider) / 2];
  const span: readonly [number, number] = side < 0 ? [far, near] : [near, far];
  if (kind === "rubber") return box(span, [-4, 4], [29, 36], "co-rubber");
  if (kind === "velcro") return box(span, [-5, 5], [27, 38], "co-velcro");
  // A hoop of spring steel, standing out from the end.
  const hoop = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * Math.PI;
    return at(near + (far - near) * Math.sin(a), 0, 33 + 6 * Math.cos(a));
  });
  return `<path class="co-hoop" d="${pathOf(hoop)}"/>`;
}

/** A glider with its middle at the track's left end: moved from there by where it is. */
function gliderAt(which: 0 | 1, slabs: number, kind: Bumper): string {
  const half = COLLISION_SETUP.glider / 2 - COLLISION_SETUP.bumper;
  const cls = `co-${SIDES[which]}`;
  // Its cross-section: a bent sheet astride the ridge, a little clear of it.
  const [ridge, lowX, lowZ] = [36.4, 15.4, 19];
  const chevron = quad([
    at(-half, -lowX, lowZ),
    at(-half, 0, ridge),
    at(-half, lowX, lowZ),
    at(-half, lowX - 2.2, lowZ - 1.6),
    at(-half, 0, ridge - 3.6),
    at(-half, -lowX + 2.2, lowZ - 1.6),
  ]);
  const front = quad([
    at(-half, 0, ridge),
    at(half, 0, ridge),
    at(half, lowX, lowZ),
    at(-half, lowX, lowZ),
  ]);
  let load = "";
  for (let i = 0; i < slabs; i++)
    load += box(
      [-0.038, 0.038],
      [-5.5, 5.5],
      [DECK + i * SLAB, DECK + (i + 1) * SLAB - 0.4],
      "co-slab",
    );
  const screws = [-0.045, 0.045]
    .map((s) => at(s, 11, 23.6))
    .map(([x, y]) => `M${f1(x)} ${f1(y)}h0`)
    .join("");
  return (
    bumperAt(1, kind) +
    `<path class="${cls}" data-side="end" d="${chevron}"/><path class="${cls}" data-side="front" d="${front}"/>` +
    box([-half, half], [-6.5, 6.5], [36, DECK], cls) +
    `<path class="co-screws" d="${screws}"/>` +
    load +
    bumperAt(-1, kind)
  );
}

function arrow(from: Flat, to: Flat, cls: string) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  if (long < 3) return "";
  const [ux, uy] = [dx / long, dy / long];
  const head = Math.min(7, long);
  const neck: Flat = [to[0] - ux * head, to[1] - uy * head];
  return `<g class="${cls}"><path d="${pathOf([from, neck])}"/><path class="co-head" d="${pathOf([to, [neck[0] - uy * 3.6, neck[1] + ux * 3.6], [neck[0] + uy * 3.6, neck[1] - ux * 3.6]], true)}"/></g>`;
}

const ORIGIN = at(0, 0, 0);

function draw(host: HTMLElement, p: CollisionFigureProps) {
  const svg = host.querySelector("svg")!;
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-draw="${name}"]`)!;
  const time = p.time();
  const now =
    time === null
      ? { x: COLLISION_SETUP.places, v: p.speeds }
      : p.run.at(Math.min(time, p.run.ends));
  let over = "";
  for (const i of [0, 1] as const) {
    const el = q(SIDES[i]);
    // Only its place is worked out at a frame: its shape changes with its load and bumpers.
    const shape = `${p.slabs[i]} ${p.bumper}`;
    if (el.dataset.shape !== shape) {
      el.innerHTML = gliderAt(i, p.slabs[i], p.bumper);
      el.dataset.shape = shape;
    }
    const m = at(now.x[i], 0, 0);
    el.setAttribute(
      "transform",
      `translate(${(m[0] - ORIGIN[0]).toFixed(2)} ${(m[1] - ORIGIN[1]).toFixed(2)})`,
    );
    el.dataset.at = now.x[i].toFixed(3);
    // Its handle goes with it.
    const [hx, hy] = at(now.x[i], 0, 34);
    const handle = host.querySelector<HTMLElement>(`[data-handle="${i}"]`);
    if (handle) {
      handle.style.left = `${((hx / L.width) * 100).toFixed(2)}%`;
      handle.style.top = `${((hy / L.height) * 100).toFixed(2)}%`;
    }
    const lift = DECK + p.slabs[i] * SLAB + 8;
    const to = (length: number, z: number) =>
      arrow(at(now.x[i], 0, z), at(now.x[i] + length, 0, z), z === lift ? "co-v" : "co-p");
    if (p.layers.speeds) over += to(now.v[i] * PER_SPEED, lift);
    if (p.layers.momenta) over += to(now.v[i] * p.masses[i] * PER_MOMENTUM, lift + 9);
  }

  // Where each was, every fifth of a second, on the front of the rail under it.
  const marks = ["", ""];
  if (p.layers.marks && time !== null) {
    const { every } = COLLISION_SETUP;
    for (let n = 0; n * every <= Math.min(time, p.run.ends) + 1e-9; n++) {
      const { x } = p.run.at(n * every);
      for (const i of [0, 1] as const) {
        const [mx, my] = at(x[i], L.track.wide + 0.2, i ? 9.4 : 12.4);
        marks[i] += `M${f1(mx)} ${f1(my)}h0`;
      }
    }
  }
  q("marks").innerHTML = marks
    .map((d, i) => d && `<path class="co-mark" data-of="${SIDES[i]}" d="${d}"/>`)
    .join("");

  if (p.layers.labels) {
    const places: Record<string, Flat> = {
      left: at(now.x[0], 0, DECK + p.slabs[0] * SLAB),
      right: at(now.x[1], 0, DECK + p.slabs[1] * SLAB),
      track: at(1.85, 0, L.track.ridge),
      blower: at(-0.19, 0, 30),
    };
    for (const [group, letter] of Object.entries(p.letters)) {
      const spot = places[group];
      if (!spot) continue;
      const [ax, ay] = spot;
      const ty = Math.max(8, ay - 30);
      over += `<path class="iso-line" data-tone="mid" d="${pathOf([
        [ax, ay],
        [ax, ty + 6],
      ])}"/><rect class="co-letter-box" x="${f1(ax - 6)}" y="${f1(ty - 6)}" width="12" height="12"/><text class="co-letter" x="${f1(ax)}" y="${f1(ty + 3.5)}">${letter}</text>`;
    }
  }
  const top = svg.querySelector("[data-over]")!;
  if (over || top.firstChild) top.innerHTML = over;
}

export function CollisionFigure(props: CollisionFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const { pick, hear } = props;

  useLayoutEffect(() => {
    latest.current = props;
    const host = art.current;
    if (!host || !stage.current) return;
    // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline
    // once. It is generated by build.mjs from the kit (no user input reaches it).
    if (!host.querySelector("svg")) {
      host.innerHTML = COLLISION_SVG;
      const over = document.createElementNS("http://www.w3.org/2000/svg", "g");
      over.setAttribute("data-over", "");
      over.setAttribute("aria-hidden", "true");
      host.querySelector("svg")!.appendChild(over);
    }
    draw(stage.current, props);
  });
  useEffect(
    () =>
      hear(() => {
        if (stage.current?.querySelector("svg")) draw(stage.current, latest.current);
      }),
    [hear],
  );

  // Choosing a legend entry picks its part out.
  useEffect(() => {
    const svg = art.current?.querySelector("svg");
    if (!svg) return;
    svg.toggleAttribute("data-pick", pick !== null);
    for (const el of svg.querySelectorAll<SVGGElement>(".co-part"))
      el.toggleAttribute("data-picked", el.dataset.piece === pick);
  }, [pick]);

  const set = (i: 0 | 1, speed: number) => {
    const [lo, hi] = props.limits[i];
    props.onSpeed(i, Math.min(hi, Math.max(lo, speed)));
  };
  const drag = useRef<{ id: number; x: number; from: number } | null>(null);
  return (
    <div
      ref={stage}
      className="iso-stage co-stage"
      role="group"
      aria-label={props.label}
      // Sized from the start, so nothing moves when the drawing is put in.
      style={
        { aspectRatio: `${L.width} / ${L.height}`, "--iso-ar": L.width / L.height } as CSSProperties
      }
    >
      <div ref={art} />
      {([0, 1] as const).map((i) => (
        <div
          key={i}
          data-handle={i}
          className="co-handle"
          tabIndex={0}
          role="slider"
          aria-label={props.names[i]}
          aria-valuemin={props.limits[i][0]}
          aria-valuemax={props.limits[i][1]}
          aria-valuenow={props.speeds[i]}
          aria-valuetext={props.words[i]}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            drag.current = { id: e.pointerId, x: e.clientX, from: props.speeds[i] };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId || Math.abs(e.clientX - d.x) < 4) return;
            // The arrow's tip keeps up with the finger.
            const scale = L.width / (stage.current?.getBoundingClientRect().width || 1);
            const perSpeed = at(PER_SPEED, 0, 0)[0] - ORIGIN[0];
            set(i, d.from + ((e.clientX - d.x) * scale) / perSpeed);
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={(e) => {
            const by = e.shiftKey ? 0.2 : 0.05;
            const speed = props.speeds[i];
            if (e.key === "ArrowRight" || e.key === "ArrowUp") set(i, speed + by);
            else if (e.key === "ArrowLeft" || e.key === "ArrowDown") set(i, speed - by);
            else if (e.key === "Home") set(i, -Infinity);
            else if (e.key === "End") set(i, Infinity);
            else if (e.key === " " || e.key === "Enter") props.onRelease();
            else return;
            e.preventDefault();
          }}
        />
      ))}
    </div>
  );
}
