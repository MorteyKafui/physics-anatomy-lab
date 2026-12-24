"use client";

/**
 * The projectile launcher, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/projectile-launcher/build.mjs, with the flight from @pa/physics. The static parts are the
 * audited drawing (art.ts); this layer lifts the clamp, turns the barrel about its mouth, and draws
 * the ball, its shadow, its path and where it lands.
 *
 * It keeps no clock: the screen's run clock tells it each moment (`hear`), so the graph shows the same
 * one. It reports what the visitor does: drag to aim, press to launch.
 */
import type { Flight, FlightMoment } from "@pa/physics";
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { LAUNCHER_LAYOUT as L, LAUNCHER_SVG } from "./art";

export interface LauncherFigureProps {
  /** The flight of this set-up, worked out, and the same without air. */
  readonly flight: Flight;
  readonly noAir: Flight;
  /** Degrees above level. */
  readonly angle: number;
  /** The mouth above the bench, m. */
  readonly height: number;
  /** A tray of sand to land in: how far along its middle is, m. */
  readonly tray: number | null;
  /** The ball under the magnet: how high its middle is after so long, m; null where there is none. */
  readonly target: ((t: number) => number) | null;
  /** When the ball hits it, s, if it does. */
  readonly met: number | null;
  /** The paths of the last launches, to compare: each flight, and when it was over. */
  readonly earlier: () => readonly (readonly [Flight, number])[];
  /** What acts on the ball, in shares of its weight on Earth, and its acceleration in Earth's g. */
  readonly forces: (now: FlightMoment) => {
    readonly weight: number;
    readonly drag: { readonly x: number; readonly y: number };
    readonly acceleration: { readonly x: number; readonly y: number };
  };
  /** The words beside the ball: "0.30 s", "1.07 m along", "0.54 m up". */
  readonly says: (now: FlightMoment) => readonly string[];
  /** The ball's width, m, and which it is, for its colour. */
  readonly diameter: number;
  readonly ball: "steel" | "light";
  /** Seconds since it left, or null while it waits in the barrel. */
  readonly time: () => number | null;
  readonly hear: (draw: () => void) => () => void;
  readonly layers: {
    readonly path: boolean;
    readonly noAir: boolean;
    readonly arrows: boolean;
    readonly forces: boolean;
    readonly acceleration: boolean;
    readonly numbers: boolean;
    readonly earlier: boolean;
    readonly labels: boolean;
  };
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  readonly valueText: string;
  readonly angles: readonly [number, number];
  readonly onAngle: (degrees: number) => void;
  readonly onLaunch: () => void;
}

const P = L.P as unknown as Projection;
type Spot = readonly [u: number, x: number, z: number];
const at = ([u, x, z]: Spot): Flat => iso([x, -u, z], P);
const f1 = (v: number) => v.toFixed(1);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const S = L.perMetre;
/** Which way the viewer is, in [u, x, z]. */
const VIEW: Spot = (() => {
  const [a, e] = [P.azimuth, P.elevation].map((d) => (d * Math.PI) / 180) as [number, number];
  return [-Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)];
})();
/** The light, from the upper left and in front, as the kit shades. */
const LIGHT: Spot = [-0.45, 0.35, 0.82];
const dot = (a: Spot, b: Spot) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A path arrow for each metre a second, in drawing units along the bench. */
const PER_SPEED = 11;
/** The ball's weight as an arrow, and an acceleration of g. */
const PER_WEIGHT = 46;
/** The hollow steel ball under the magnet is 50 mm across. */
export const TARGET = { x: L.hung.u / S, y: L.hung.z / S, diameter: (2 * L.hung.r) / S } as const;
/** How far from its middle a ball can land and still be in the sand, m. */
export const TRAY = L.tray.r / S;

/**
 * A turned part on the barrel's own axis, from `from` to `to` behind the mouth: its side in facets,
 * each toned by how it faces the light, and the end that faces the viewer.
 */
function turned(mouth: Spot, angle: number, from: number, to: number, r: number, kind: string) {
  const along: Spot = [Math.cos(angle), 0, Math.sin(angle)];
  const up: Spot = [-Math.sin(angle), 0, Math.cos(angle)];
  const N = 20;
  const out = (i: number): Spot => {
    const a = (2 * Math.PI * i) / N;
    return [up[0] * Math.cos(a), Math.sin(a), up[2] * Math.cos(a)];
  };
  const point = (s: number, i: number) => {
    const o = out(i);
    return at([
      mouth[0] + along[0] * s + o[0] * r,
      mouth[1] + o[1] * r,
      mouth[2] + along[2] * s + o[2] * r,
    ]);
  };
  let svg = "";
  for (let i = 0; i < N; i++) {
    const normal = out(i + 0.5);
    if (dot(normal, VIEW) <= 0) continue;
    const tone = clamp(Math.round(1.6 + 2.2 * dot(normal, LIGHT)), 0, 3);
    svg += `<path data-tone="${tone}" d="${pathOf([point(from, i), point(to, i), point(to, i + 1), point(from, i + 1)], true)}"/>`;
  }
  const front = dot(along, VIEW) > 0;
  const end = Array.from({ length: N }, (_, i) => point(front ? to : from, i));
  return `<g class="pl-turned" data-kind="${kind}">${svg}<path data-tone="${front ? 1 : 2}" d="${pathOf(end, true)}"/></g>`;
}

function barrelOf(mouth: Spot, angle: number) {
  const { long, r } = L.barrel;
  const parts: readonly (readonly [number, number, number, string])[] = [
    [-long - 4, -long, 1.6, "steel"],
    [-long, -long + 5, r, "black"],
    [-long + 5, -3, r - 0.6, "body"],
    [-long + 9, -long + 10.6, r - 0.2, "brass"],
    [-9, -7.4, r - 0.2, "brass"],
    [-3, 0, r, "black"],
  ];
  // The end nearer the viewer is drawn last.
  const front = Math.cos(angle) * VIEW[0] + Math.sin(angle) * VIEW[2] > 0;
  const drawn = parts.map(([a, b, w, kind]) => ({ a, svg: turned(mouth, angle, a, b, w, kind) }));
  drawn.sort((p, q) => (front ? p.a - q.a : q.a - p.a));
  // The bands stand on the body, so they come after it whichever way it points.
  const bands = drawn.filter((d) => d.svg.includes('"brass"'));
  const rest = drawn.filter((d) => !d.svg.includes('"brass"'));
  const i = rest.findIndex((d) => d.svg.includes('"body"'));
  rest.splice(i + 1, 0, ...bands);
  return rest.map((d) => d.svg).join("");
}

const spotOf = (m: { x: number; y: number }): Spot => [m.x * S, 0, m.y * S];

/** Points along a whole flight, each worked out once: they are drawn again at every frame. */
const POINTS = 90;
const lines = new WeakMap<Flight, readonly string[]>();
function lineOf(flight: Flight) {
  const had = lines.get(flight);
  if (had) return had;
  const line = Array.from({ length: POINTS + 1 }, (_, i) => {
    const [x, y] = at(spotOf(flight.at((flight.landing.t * i) / POINTS)));
    return `${f1(x)} ${f1(y)}`;
  });
  lines.set(flight, line);
  return line;
}

/** The flight up to a moment, as a line. */
function pathTo(flight: Flight, until: number) {
  const whole = Math.min(POINTS, Math.floor((until / flight.landing.t) * POINTS));
  const [x, y] = at(spotOf(flight.at(until)));
  return `M${lineOf(flight)
    .slice(0, whole + 1)
    .join("L")}L${f1(x)} ${f1(y)}`;
}

/** Puts a drawing in only when it is another one: what stands still is not drawn again. */
const shown = new WeakMap<Element, string>();
function put(el: Element, key: string, html: () => string) {
  if (shown.get(el) === key) return;
  shown.set(el, key);
  el.innerHTML = html();
}

/** An arrow, with its letter past its tip where it has one. */
function arrow(from: Flat, to: Flat, name: string, letter = "") {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  if (long < 3) return "";
  const [ux, uy] = [dx / long, dy / long];
  const h = Math.min(8, long);
  const neck = [to[0] - ux * h, to[1] - uy * h] as const;
  return `<g class="pl-arrow" data-arrow="${name}"><path d="M${f1(from[0])} ${f1(from[1])}L${f1(neck[0])} ${f1(neck[1])}"/><path class="pl-head" d="M${f1(to[0])} ${f1(to[1])}L${f1(neck[0] - uy * h * 0.45)} ${f1(neck[1] + ux * h * 0.45)}L${f1(neck[0] + uy * h * 0.45)} ${f1(neck[1] - ux * h * 0.45)}z"/>${letter && `<text class="pl-name" x="${f1(to[0] + ux * 11)}" y="${f1(to[1] + uy * 11 + 6)}">${letter}</text>`}</g>`;
}

const ellipse = (u: number, r: number, squash = 1): Flat[] =>
  Array.from({ length: 24 }, (_, i) => {
    const a = (2 * Math.PI * i) / 24;
    return at([u + r * Math.cos(a), r * squash * Math.sin(a), L.paper]);
  });

/** Everything that changes, at one moment. */
function draw(svg: SVGSVGElement, p: LauncherFigureProps) {
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-${name}]`)!;
  const t = p.time();
  const angle = (p.angle * Math.PI) / 180;
  const mouth: Spot = [0, 0, p.height * S];
  const [a, b] = [at([0, 0, L.ref]), at(mouth)];
  q("head").setAttribute("transform", `translate(0 ${(b[1] - a[1]).toFixed(2)})`);
  put(q("barrel"), `${p.angle} ${p.height}`, () => barrelOf(mouth, angle));

  const hit = t !== null && p.met !== null && t >= p.met;
  const over = t !== null && t >= p.flight.landing.t;
  const now: FlightMoment = p.flight.at(hit ? p.met! : (t ?? 0));
  q("tray").style.display = p.tray === null ? "none" : "";
  if (p.tray !== null) {
    const [from, to] = [at([L.tray.u, 0, 0]), at([p.tray * S, 0, 0])];
    q("tray").setAttribute(
      "transform",
      `translate(${(to[0] - from[0]).toFixed(2)} ${(to[1] - from[1]).toFixed(2)})`,
    );
  }
  svg.querySelector<SVGGElement>('[data-piece="hanger"]')!.style.display = p.target ? "" : "none";
  // The ball rests on the paper when it lands: its middle was worked out to the paper itself.
  const r = (p.diameter / 2) * S;
  const [cx, cy] = at(spotOf(now));
  let ground = "";
  let flight = "";
  // The paths that do not change as it flies are a drawing of their own, behind the rest.
  let behind = "";
  if (p.layers.earlier)
    for (const [was, until] of p.earlier())
      behind += `<path class="pl-earlier" d="${pathTo(was, until)}"/>`;
  if (p.target) {
    const high = p.target(hit ? p.met! : (t ?? 0));
    const [hx, hy] = at([L.hung.u, 0, high * S]);
    const wide = L.hung.r * P.scale * Math.sqrt(1.6);
    // Where it was let go from, once it is on its way.
    if (high < TARGET.y - 0.01) {
      const [ox, oy] = at([L.hung.u, 0, L.hung.z]);
      flight += `<path class="pl-fell" d="M${f1(ox)} ${f1(oy)}V${f1(hy)}"/>`;
    }
    flight += `<g class="pl-target"><circle cx="${f1(hx)}" cy="${f1(hy)}" r="${f1(wide)}"/><circle class="pl-shine" cx="${f1(hx - wide * 0.35)}" cy="${f1(hy - wide * 0.4)}" r="${f1(wide * 0.26)}"/></g>`;
  }
  if (p.layers.noAir)
    behind += `<path class="pl-no-air" d="${pathTo(p.noAir, p.noAir.landing.t)}"/>`;
  if (t !== null) {
    const high = clamp(1 - now.y / 1.6, 0.25, 1);
    ground += `<path class="pl-shadow" style="opacity:${(0.4 * high).toFixed(2)}" d="${pathOf(ellipse(now.x * S, r * (1.5 - high * 0.4)), true)}"/>`;
    if (over && !hit)
      ground += `<path class="pl-mark" d="${pathOf(ellipse(now.x * S, r * 1.9), true)}"/><path class="pl-mark" d="${pathOf([at([now.x * S, r * 1.9, L.paper]), at([now.x * S, 30, L.paper + 0.2])])}"/>`;
    if (p.layers.path) flight += `<path class="pl-path" d="${pathTo(p.flight, now.t)}"/>`;
    flight += `<g class="pl-ball" data-ball="${p.ball}"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * P.scale * Math.sqrt(1.6))}"/><circle class="pl-shine" cx="${f1(cx - r * 0.35)}" cy="${f1(cy - r * 0.4)}" r="${f1(r * 0.4)}"/></g>`;
    if (hit) {
      const ray = (i: number) => {
        const a = (Math.PI * i) / 4 + 0.2;
        const [dx, dy] = [Math.cos(a), Math.sin(a)];
        return `M${f1(cx + dx * 15)} ${f1(cy + dy * 15)}L${f1(cx + dx * 23)} ${f1(cy + dy * 23)}`;
      };
      flight += `<path class="pl-mark" data-hit="" d="${Array.from({ length: 8 }, (_, i) => ray(i)).join("")}"/>`;
    }
    if (p.layers.forces && !over) {
      const { drag, weight } = p.forces(now);
      const [u, , z] = spotOf(now);
      const end = (x: number, y: number) => at([u + x * PER_WEIGHT, 0, z + y * PER_WEIGHT]);
      flight +=
        arrow([cx - 14, cy], [end(0, -weight)[0] - 14, end(0, -weight)[1]], "weight", "mg") +
        arrow([cx, cy], end(drag.x, drag.y), "drag");
    }
    if (p.layers.acceleration && !over) {
      const { acceleration: a } = p.forces(now);
      const [u, , z] = spotOf(now);
      const [ex, ey] = at([u + a.x * PER_WEIGHT, 0, z + a.y * PER_WEIGHT]);
      flight += arrow([cx + 17, cy], [ex + 17, ey], "acceleration", "a");
    }
    if (p.layers.numbers) {
      // On the side with the room, and never off the top.
      const left = cx > L.width - 190;
      const y = clamp(cy - 64, 20, L.height - 60);
      flight += `<text class="pl-numbers" data-side="${left ? "left" : "right"}" x="${f1(cx + (left ? -22 : 22))}" y="${f1(y)}">${p
        .says(now)
        .map(
          (line, i) =>
            `<tspan x="${f1(cx + (left ? -22 : 22))}" dy="${i ? 20 : 0}">${line}</tspan>`,
        )
        .join("")}</text>`;
    }
    if (p.layers.arrows && !over) {
      const [u, , z] = spotOf(now);
      flight +=
        arrow([cx, cy], at([u + now.vx * PER_SPEED, 0, z]), "along") +
        arrow([cx, cy], at([u, 0, z + now.vy * PER_SPEED]), "up");
    }
  }
  q("ground").innerHTML = ground;
  put(q("behind"), behind, () => behind);
  q("flight").innerHTML = flight;

  let letters = "";
  if (p.layers.labels)
    for (const [group, letter] of Object.entries(p.letters)) {
      if (group === "hanger" && !p.target) continue;
      const anchor = (L.anchors as Record<string, Spot>)[group];
      if (!anchor) continue;
      const [ax, ay] = at([anchor[0], anchor[1], group === "launcher" ? p.height * S : anchor[2]]);
      letters += `<path class="iso-line" data-tone="mid" d="M${f1(ax)} ${f1(ay)}v-18"/><rect class="pl-letter-box" x="${f1(ax - 7)}" y="${f1(ay - 32)}" width="14" height="14"/><text class="pl-letter" x="${f1(ax)}" y="${f1(ay - 21.4)}">${letter}</text>`;
    }
  put(q("over"), letters, () => letters);
}

export function LauncherFigure(props: LauncherFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const { angle, angles, pick, hear } = props;
  const [lo, hi] = angles;

  useLayoutEffect(() => {
    const host = stage.current;
    if (!host) return;
    // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline
    // once. It is generated by build.mjs from the kit (no user input reaches it).
    if (!host.querySelector("svg")) {
      host.innerHTML = LAUNCHER_SVG;
      const over = document.createElementNS("http://www.w3.org/2000/svg", "g");
      over.setAttribute("data-over", "");
      over.setAttribute("aria-hidden", "true");
      host.querySelector("svg")!.appendChild(over);
    }
    draw(host.querySelector("svg")!, props);
  });
  useEffect(
    () =>
      hear(() => {
        const svg = stage.current?.querySelector("svg");
        if (svg) draw(svg, latest.current);
      }),
    [hear],
  );

  // Choosing a legend entry picks its part out.
  useEffect(() => {
    const svg = stage.current?.querySelector("svg");
    if (!svg) return;
    svg.toggleAttribute("data-pick", pick !== null);
    for (const el of svg.querySelectorAll<SVGGElement>(".pl-part"))
      el.toggleAttribute("data-picked", el.dataset.piece === pick);
  }, [pick]);

  const set = (degrees: number) => props.onAngle(clamp(Math.round(degrees), lo, hi));
  const drag = useRef<{ id: number; y: number; from: number } | null>(null);
  return (
    <div
      ref={stage}
      className="iso-stage pl-stage"
      tabIndex={0}
      role="slider"
      aria-orientation="vertical"
      aria-label={props.label}
      aria-valuemin={lo}
      aria-valuemax={hi}
      aria-valuenow={angle}
      aria-valuetext={props.valueText}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        drag.current = { id: e.pointerId, y: e.clientY, from: angle };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        // Up the stage is up: its whole height is the launcher's whole turn.
        const tall = stage.current?.getBoundingClientRect().height || 1;
        const next = d.from + ((d.y - e.clientY) / tall) * (hi - lo) * 1.4;
        if (Math.round(next) !== angle) set(next);
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        const by = e.shiftKey ? 10 : 1;
        if (e.key === "ArrowUp" || e.key === "ArrowRight") set(angle + by);
        else if (e.key === "ArrowDown" || e.key === "ArrowLeft") set(angle - by);
        else if (e.key === "Home") set(lo);
        else if (e.key === "End") set(hi);
        else if (e.key === " " || e.key === "Enter") props.onLaunch();
        else return;
        e.preventDefault();
      }}
      // Sized from the start, so nothing moves when the drawing is put in.
      style={
        { aspectRatio: `${L.width} / ${L.height}`, "--iso-ar": L.width / L.height } as CSSProperties
      }
    />
  );
}
