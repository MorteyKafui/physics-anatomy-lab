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

/** The flight up to a moment, as a line. */
function pathTo(flight: Flight, until: number) {
  const steps = Math.max(2, Math.ceil((until / flight.landing.t) * 90));
  return pathOf(
    Array.from({ length: steps + 1 }, (_, i) => at(spotOf(flight.at((until * i) / steps)))),
  );
}

function arrow(from: Flat, to: Flat, name: string) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  if (long < 3) return "";
  const [ux, uy] = [dx / long, dy / long];
  const h = Math.min(8, long);
  const neck = [to[0] - ux * h, to[1] - uy * h] as const;
  return `<g class="pl-arrow" data-arrow="${name}"><path d="M${f1(from[0])} ${f1(from[1])}L${f1(neck[0])} ${f1(neck[1])}"/><path class="pl-head" d="M${f1(to[0])} ${f1(to[1])}L${f1(neck[0] - uy * h * 0.45)} ${f1(neck[1] + ux * h * 0.45)}L${f1(neck[0] + uy * h * 0.45)} ${f1(neck[1] - ux * h * 0.45)}z"/></g>`;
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
  q("barrel").innerHTML = barrelOf(mouth, angle);

  const over = t !== null && t >= p.flight.landing.t;
  const now: FlightMoment = p.flight.at(t ?? 0);
  // The ball rests on the paper when it lands: its middle was worked out to the paper itself.
  const r = (p.diameter / 2) * S;
  const [cx, cy] = at(spotOf(now));
  let ground = "";
  let flight = "";
  if (p.layers.noAir)
    flight += `<path class="pl-no-air" d="${pathTo(p.noAir, p.noAir.landing.t)}"/>`;
  if (t !== null) {
    const high = clamp(1 - now.y / 1.6, 0.25, 1);
    ground += `<path class="pl-shadow" style="opacity:${(0.4 * high).toFixed(2)}" d="${pathOf(ellipse(now.x * S, r * (1.5 - high * 0.4)), true)}"/>`;
    if (over)
      ground += `<path class="pl-mark" d="${pathOf(ellipse(now.x * S, r * 1.9), true)}"/><path class="pl-mark" d="${pathOf([at([now.x * S, r * 1.9, L.paper]), at([now.x * S, 30, L.paper + 0.2])])}"/>`;
    if (p.layers.path) flight += `<path class="pl-path" d="${pathTo(p.flight, now.t)}"/>`;
    flight += `<g class="pl-ball" data-ball="${p.ball}"><circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r * P.scale * Math.sqrt(1.6))}"/><circle class="pl-shine" cx="${f1(cx - r * 0.35)}" cy="${f1(cy - r * 0.4)}" r="${f1(r * 0.4)}"/></g>`;
    if (p.layers.arrows && !over) {
      const [u, , z] = spotOf(now);
      flight +=
        arrow([cx, cy], at([u + now.vx * PER_SPEED, 0, z]), "along") +
        arrow([cx, cy], at([u, 0, z + now.vy * PER_SPEED]), "up");
    }
  }
  q("ground").innerHTML = ground;
  q("flight").innerHTML = flight;

  let letters = "";
  if (p.layers.labels)
    for (const [group, letter] of Object.entries(p.letters)) {
      const anchor = (L.anchors as Record<string, Spot>)[group];
      if (!anchor) continue;
      const [ax, ay] = at([anchor[0], anchor[1], group === "launcher" ? p.height * S : anchor[2]]);
      letters += `<path class="iso-line" data-tone="mid" d="M${f1(ax)} ${f1(ay)}v-18"/><rect class="pl-letter-box" x="${f1(ax - 7)}" y="${f1(ay - 32)}" width="14" height="14"/><text class="pl-letter" x="${f1(ax)}" y="${f1(ay - 21.4)}">${letter}</text>`;
    }
  q("over").innerHTML = letters;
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
