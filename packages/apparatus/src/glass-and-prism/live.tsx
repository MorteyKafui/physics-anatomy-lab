"use client";

/**
 * Glass block and prism, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/glass-and-prism/build.mjs, answering the model in @pa/physics. The static parts are the
 * audited drawing (art.ts); this layer draws what turns, changes shape or is clear: the ray box, the
 * block, the protractor under it, and the light on the paper.
 *
 * It is controlled: the screen owns the set-up, and this reports what the visitor does to the
 * drawing (drags the ray box round, presses the keys).
 */
import type { Spot } from "@pa/physics";
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { GLASS_LAYOUT as L, GLASS_SVG } from "./art";
import {
  aimAt,
  byColour,
  DISH,
  edgeOf,
  endOf,
  EYE,
  LAMP,
  pinOf,
  raysOf,
  THICK,
  type GlassSetup,
  type Ray,
} from "./light";

export interface GlassFigureProps {
  readonly setup: GlassSetup;
  readonly layers: { readonly labels: boolean };
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  readonly valueText: string;
  readonly onAngle: (deg: number) => void;
  /** Space or Enter: the next block. */
  readonly onNext: () => void;
}

/** How far round the ray box goes, degrees. */
export const STEEPEST = 85;

const P = L.P as unknown as Projection;
const TALL = 18;
/** A place in the plan, at a height. */
const at = ([x, y]: Spot, z: number): Flat => iso([-y, -x, z], P);
const f1 = (v: number) => v.toFixed(1);
/** Along the way to the viewer, in the plan: a side facing it is seen. */
const VIEW: Spot = (() => {
  const a = (P.azimuth * Math.PI) / 180;
  return [-Math.sin(a), -Math.cos(a)];
})();
/** The light comes from the upper left, as on every bench. */
const LAMPWARD: Spot = [-0.55, -0.83];

interface Side {
  readonly d: string;
  readonly seen: boolean;
  /** 0 in shade to 1 facing the light. */
  readonly lit: number;
}
/** The upright sides of a solid standing on the paper, furthest first. */
function sidesOf(corners: readonly Spot[], z0: number, z1: number): Side[] {
  return corners
    .map((a, i) => {
      const b = corners[(i + 1) % corners.length]!;
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const out: Spot = [(b[1] - a[1]) / long, -(b[0] - a[0]) / long];
      const toward = out[0] * VIEW[0] + out[1] * VIEW[1];
      return {
        d: pathOf([at(a, z0), at(b, z0), at(b, z1), at(a, z1)], true),
        seen: toward > 1e-6,
        lit: (1 + out[0] * LAMPWARD[0] + out[1] * LAMPWARD[1]) / 2,
        near: ((a[0] + b[0]) * VIEW[0] + (a[1] + b[1]) * VIEW[1]) / 2,
      };
    })
    .sort((a, b) => a.near - b.near);
}
const top = (corners: readonly Spot[], z: number) =>
  pathOf(
    corners.map((c) => at(c, z)),
    true,
  );

/** The protractor printed on the paper: a mark every 5°, longer every 10, a number every 30. */
const PRINT = (() => {
  const Z = L.sheet;
  const R = 104;
  const way = (deg: number, r: number): Spot => {
    const a = (deg * Math.PI) / 180;
    return [r * Math.sin(a), r * Math.cos(a)];
  };
  let [fine, bold, words] = ["", "", ""];
  for (let deg = 0; deg < 360; deg += 5) {
    const long = deg % 30 === 0 ? 9 : deg % 10 === 0 ? 6 : 3.5;
    const d = pathOf([at(way(deg, R), Z), at(way(deg, R - long), Z)]);
    if (deg % 30 === 0) bold += d;
    else fine += d;
    if (deg % 30 === 0) {
      const [x, y] = at(way(deg, R + 9), Z);
      const half = deg % 180;
      words += `<text class="gp-number" x="${f1(x)}" y="${f1(y + 3)}">${half > 90 ? 180 - half : half}</text>`;
    }
  }
  const ring = pathOf(
    Array.from({ length: 72 }, (_, i) => at(way(i * 5, R), Z)),
    true,
  );
  const normal = pathOf([at([0, 124], Z), at([0, -124], Z)]);
  return `<path class="gp-print" d="${ring}${fine}"/><path class="gp-print" data-bold d="${bold}"/><path class="gp-normal" d="${normal}"/>${words}`;
})();

/** The ray box, its slit at the end of the ray: drawn at whatever angle it stands. */
function boxAt(deg: number): string {
  const a = (deg * Math.PI) / 180;
  const along: Spot = [Math.sin(a), -Math.cos(a)];
  const across: Spot = [Math.cos(a), Math.sin(a)];
  const spot = (back: number, side: number): Spot => [
    -(LAMP + back) * along[0] + side * across[0],
    -(LAMP + back) * along[1] + side * across[1],
  ];
  const rect = (b0: number, b1: number, s: number) => [
    spot(b0, -s),
    spot(b0, s),
    spot(b1, s),
    spot(b1, -s),
  ];
  const solid = (corners: readonly Spot[], z0: number, z1: number, tone: number) =>
    sidesOf(corners, z0, z1)
      .filter((s) => s.seen)
      .map(
        (s) =>
          `<path class="gp-box" style="--gp-lit:${(tone * (0.35 + 0.65 * s.lit)).toFixed(2)}" d="${s.d}"/>`,
      )
      .join("") +
    `<path class="gp-box" data-top style="--gp-lit:${tone}" d="${top(corners, z1)}"/>`;
  // Slots over the lamp let its heat out.
  const slots = [18, 23, 28].map((b) => pathOf([at(spot(b, 7), 24), at(spot(b, -7), 24)])).join("");
  const slit = pathOf([at(spot(-0.2, 0), 1), at(spot(-0.2, 0), 14)]);
  const nose = solid(rect(0, 9, 8), L.sheet, 18, 0.8);
  const body = solid(rect(9, 44, 14), L.sheet, 24, 1);
  const [x0, y0] = at(spot(44, 0), 12);
  const [u, x, z] = L.terminals[0]!;
  const [x1, y1] = at([u, -x], z);
  const lead = `<path class="gp-lead" d="M${f1(x0)} ${f1(y0)}C${f1(x0 - 10)} ${f1(y0 - 26)} ${f1((x0 + x1) / 2)} ${f1(Math.min(y0, y1) + 26)} ${f1(x1)} ${f1(y1)}"/>`;
  // Whichever is further from the viewer is drawn first.
  const facing = along[0] * VIEW[0] + along[1] * VIEW[1] > 0;
  return (
    lead +
    (facing ? body + nose : nose + body) +
    `<path class="gp-slots" d="${slots}"/>` +
    (facing ? `<path class="gp-slit" d="${slit}"/>` : "")
  );
}

/** The dish of water: its far wall and the water, drawn before the block, and its near wall after it. */
const DISH_DRAWN = (() => {
  const ring: Spot[] = Array.from({ length: 72 }, (_, i) => {
    const a = (i * Math.PI) / 36;
    return [DISH * Math.cos(a), DISH * Math.sin(a)];
  });
  const sides = sidesOf(ring, L.sheet, 22);
  const wall = (seen: boolean) =>
    `<path class="gp-dish" d="${sides
      .filter((s) => s.seen === seen)
      .map((s) => s.d)
      .join("")}"/>`;
  return {
    behind: `${wall(false)}<path class="gp-water" d="${top(ring, 14)}"/>`,
    before: `${wall(true)}<path class="gp-rim" d="${top(ring, 22)}"/>`,
  };
})();

/** A pin standing in the plan: its steel, and a round head. */
function pinAt(spot: Spot, from: number, to: number, name: string) {
  const [[x0, y0], [x1, y1]] = [at(spot, from), at(spot, to)];
  return `<g class="gp-pin" data-pin="${name}"><path d="M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}"/><circle cx="${f1(x1)}" cy="${f1(y1)}" r="5"/><circle class="gp-shine" cx="${f1(x1 - 1.6)}" cy="${f1(y1 - 1.8)}" r="1.4"/></g>`;
}

/** An eye, looking along a direction of the drawing. */
export function eyeAt([x, y]: Flat, [u, v]: Flat, size: number) {
  const turn = (Math.atan2(v, u) * 180) / Math.PI;
  const s = size;
  return `<g class="gp-eye" transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(turn)})"><path d="M${f1(-s)} ${f1(-s * 0.8)}Q${f1(s * 0.9)} ${f1(-s * 0.75)} ${f1(s)} 0Q${f1(s * 0.9)} ${f1(s * 0.75)} ${f1(-s)} ${f1(s * 0.8)}"/><circle cx="${f1(s * 0.42)}" cy="0" r="${f1(s * 0.4)}"/></g>`;
}

/** Everything that changes, drawn into the figure. */
function draw(svg: SVGSVGElement, p: GlassFigureProps) {
  const { setup: s } = p;
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-draw="${name}"]`)!;
  const print = q("print");
  // The room is dark, so the paper is too; its print shows faintly.
  if (!print.firstChild) {
    const { across, deep } = L.paper;
    const sheet: Spot[] = [
      [-across, -deep],
      [across, -deep],
      [across, deep],
      [-across, deep],
    ];
    print.innerHTML = `<path class="gp-dark" d="${top(sheet, L.sheet)}"/>${PRINT}`;
  }
  const path = (r: Ray) =>
    `<path opacity="${r.strength.toFixed(2)}" d="${pathOf([at(r.from, L.sheet), at(endOf(r, L.paper.across, L.paper.deep), L.sheet)])}"/>`;
  q("light").innerHTML = byColour(raysOf(s))
    .map(([ink, rays]) => `<g class="gp-ray" style="stroke:${ink}">${rays.map(path).join("")}</g>`)
    .join("");
  const pin = s.shape === "pin" ? pinOf(s) : null;
  q("box").innerHTML = pin ? "" : boxAt(s.angle);

  const edge = edgeOf(s.shape);
  const sides = sidesOf(edge, L.sheet, TALL);
  // A curve is drawn as many narrow sides, with no line between them.
  const round = s.shape === "half" ? " data-round" : "";
  const glass = (seen: boolean) =>
    sides
      .filter((side) => side.seen === seen)
      .map(
        (side) =>
          `<path class="gp-glass" ${seen ? "data-near" : ""}${round} style="--gp-lit:${side.lit.toFixed(2)}" d="${side.d}"/>`,
      )
      .join("");
  const q2 = q("block");
  q2.dataset.material = s.unmarked ? "unmarked" : s.material;
  const wet = s.round === "water";
  q2.innerHTML =
    (wet ? DISH_DRAWN.behind : "") +
    glass(false) +
    glass(true) +
    `<path class="gp-glass" data-top d="${top(edge, TALL)}"/>` +
    // The bright line where two faces meet, on the corners alone.
    (s.shape === "half"
      ? ""
      : `<path class="gp-edge" d="${edge.map((c) => pathOf([at(c, L.sheet), at(c, TALL)])).join("")}"/>`) +
    (wet ? DISH_DRAWN.before : "");
  if (pin) {
    // The pin stands behind the block; another, stood on top, marks where it seems to be.
    const a = (s.angle * Math.PI) / 180;
    const eye: Spot = [-pin.exit - EYE * Math.sin(a), EYE * Math.cos(a)];
    const [e, f] = [at(eye, L.sheet), at([-pin.exit, 0], L.sheet)];
    q2.innerHTML +=
      pinAt([0, -pin.seems], TALL, TALL + 26, "seems") +
      pinAt([0, -THICK - 2], L.sheet, 34, "real") +
      eyeAt(e, [f[0] - e[0], f[1] - e[1]], 15);
  }

  let over = "";
  if (p.layers.labels) {
    const a = (s.angle * Math.PI) / 180;
    const places: Record<string, Flat | undefined> = {
      box: at([-(LAMP + 26) * Math.sin(a), (LAMP + 26) * Math.cos(a)], 24),
      block: at(s.shape === "half" ? [18, 30] : [20, -18], TALL),
      paper: at([L.anchors.paper[0], -L.anchors.paper[1]], L.anchors.paper[2]),
      pack: at([L.anchors.pack[0], -L.anchors.pack[1]], L.anchors.pack[2]),
    };
    if (pin) places.box = undefined;
    for (const [group, letter] of Object.entries(p.letters)) {
      const spot = places[group];
      if (!spot) continue;
      const [ax, ay] = spot;
      const ty = ay - 24;
      over += `<path class="iso-line" data-tone="mid" d="${pathOf([
        [ax, ay],
        [ax, ty + 6],
      ])}"/><rect class="gp-letter-box" x="${f1(ax - 6)}" y="${f1(ty - 6)}" width="12" height="12"/><text class="gp-letter" x="${f1(ax)}" y="${f1(ty + 3.5)}">${letter}</text>`;
    }
  }
  svg.querySelector("[data-over]")!.innerHTML = over;
}

/** The plan's place under a point of the drawing, on the paper. */
function planOf(x: number, y: number): Spot {
  const [ox, oy] = at([0, 0], L.sheet);
  const [ax, ay] = at([1, 0], L.sheet);
  const [bx, by] = at([0, 1], L.sheet);
  const [a, b, c, d] = [ax - ox, bx - ox, ay - oy, by - oy];
  const all = a * d - b * c;
  return [((x - ox) * d - (y - oy) * b) / all, ((y - oy) * a - (x - ox) * c) / all];
}

export function GlassFigure(props: GlassFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const { setup, pick, onAngle } = props;

  useLayoutEffect(() => {
    const host = stage.current;
    if (!host) return;
    // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline
    // once. It is generated by build.mjs from the kit (no user input reaches it).
    let svg = host.querySelector("svg");
    if (!svg) {
      host.innerHTML = GLASS_SVG;
      svg = host.querySelector("svg")!;
      const over = document.createElementNS("http://www.w3.org/2000/svg", "g");
      over.setAttribute("data-over", "");
      over.setAttribute("aria-hidden", "true");
      svg.appendChild(over);
    }
    draw(svg, props);
  });

  // Choosing a legend entry picks its part out.
  useEffect(() => {
    const svg = stage.current?.querySelector("svg");
    if (!svg) return;
    svg.toggleAttribute("data-pick", pick !== null);
    for (const el of svg.querySelectorAll<SVGGElement>(".gp-part"))
      el.toggleAttribute("data-picked", el.dataset.piece === pick);
  }, [pick]);

  const set = (deg: number) => onAngle(Math.min(STEEPEST, Math.max(0, deg)));
  const turn = (clientX: number, clientY: number) => {
    const b = stage.current!.getBoundingClientRect();
    const scale = L.width / (b.width || 1);
    const spot = planOf((clientX - b.left) * scale, (clientY - b.top) * scale);
    onAngle(aimAt(setup, spot, STEEPEST));
  };
  return (
    <div
      ref={stage}
      className="iso-stage gp-stage"
      tabIndex={0}
      role="slider"
      aria-label={props.label}
      aria-valuemin={0}
      aria-valuemax={STEEPEST}
      aria-valuenow={setup.angle}
      aria-valuetext={props.valueText}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) turn(e.clientX, e.clientY);
      }}
      onKeyDown={(e) => {
        const by = e.shiftKey ? 5 : 0.5;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") set(setup.angle + by);
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") set(setup.angle - by);
        else if (e.key === "Home") set(0);
        else if (e.key === "End") set(STEEPEST);
        else if (e.key === " " || e.key === "Enter") props.onNext();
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
