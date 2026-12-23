"use client";

/**
 * A load on a spring, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/mass-on-a-spring/build.mjs, bouncing by the model in @pa/physics. The static parts are the
 * audited drawing (art.ts); this layer draws the spring at its length, moves the hanger with it, and
 * shows the masses that are on, where the load hangs still, and the two forces.
 *
 * It keeps no clock: the screen's run clock tells it each moment (`hear`), so the graph shows the same
 * one. It reports what the visitor does: drag the masses down and let go.
 */
import { springMotion, springStretch, type LoadedSpring } from "@pa/physics";
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { SPRING_LAYOUT as L, SPRING_SVG } from "./art";

export interface SpringFigureProps {
  readonly spring: LoadedSpring;
  /** Acceleration of free fall where the bench stands, m/s². */
  readonly g: number;
  /** How far below its rest the load is held, m. */
  readonly pull: number;
  /** The moment to draw: seconds since it was let go, or null while it is held. */
  readonly time: () => number | null;
  /** Calls back at every moment that has to be drawn; returns how to stop. */
  readonly hear: (draw: () => void) => () => void;
  readonly layers: { readonly rest: boolean; readonly forces: boolean; readonly labels: boolean };
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  readonly valueText: string;
  /** The most it can be pulled, m. */
  readonly pullMax: number;
  readonly onPull: (metres: number) => void;
  readonly onRelease: () => void;
}

/** The slotted masses, and the spring as it was wound. */
export const SPRING_SETUP = {
  /** The hanger and each slotted mass, kg. */
  each: 0.05,
  most: L.disc.n + 1,
  /** Loop to loop with nothing on it, m. */
  natural: 0.12,
  turns: 14,
} as const;

const P = L.P as unknown as Projection;
const [HX, HY] = L.hang;
const at = (x: number, y: number, z: number): Flat => iso([x, y, z], P);
const f1 = (v: number) => v.toFixed(1);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const RADIUS = 9;
const LOOP = 9;
/** Units of drawing for a newton. */
const NEWTON = 15;
const TURN = (P.azimuth * Math.PI) / 180;

/** How far up the drawing a unit of height goes. */
const RISE = at(0, 0, 1)[1] - at(0, 0, 0)[1];
const STEPS = 18;
const TOTAL = SPRING_SETUP.turns * STEPS;
/**
 * Every place along the coil at height zero, and whether it is on the near side. Only the heights
 * change as the spring moves, so this is worked out once and a frame only adds them.
 */
const COIL = Array.from({ length: TOTAL + 1 }, (_, i) => {
  const a = (2 * Math.PI * i) / STEPS + TURN + Math.PI / 2;
  const [x, y] = at(HX + RADIUS * Math.cos(a), HY + RADIUS * Math.sin(a), 0);
  return { x: f1(x), y, front: Math.cos(a + Math.PI / STEPS - TURN) >= -1e-9 };
});

/** The coil from its top loop to its bottom one: the halves behind the axis, and those in front. */
function coil(top: number, bottom: number) {
  const [from, to] = [top - LOOP, bottom + LOOP];
  const spot = (i: number) =>
    `${COIL[i]!.x} ${f1(COIL[i]!.y + (from + ((to - from) * i) / TOTAL) * RISE)}`;
  let [back, front] = ["", ""];
  for (let i = 0; i < TOTAL; i++) {
    const near = COIL[i]!.front;
    const starts = i === 0 || COIL[i - 1]!.front !== near;
    const piece = `${starts ? `M${spot(i)}` : ""}L${spot(i + 1)}`;
    if (near) front += piece;
    else back += piece;
  }
  const [x, y] = at(HX, HY, 0);
  const up = (z: number) => `${f1(x)} ${f1(y + z * RISE)}`;
  front += `M${up(top)}L${up(from + 2)}L${spot(0)}` + `M${spot(TOTAL)}L${up(to - 2)}L${up(bottom)}`;
  return { back, front };
}

/** Puts a drawing in only when it is another one: most of what stands still stays as it is. */
const shown = new WeakMap<Element, string>();
function put(el: Element, html: string) {
  if (shown.get(el) === html) return;
  shown.set(el, html);
  el.innerHTML = html;
}

function arrow(from: Flat, to: Flat, name: string) {
  const down = Math.sign(to[1] - from[1]) || 1;
  const [x, y] = to;
  const long = Math.abs(to[1] - from[1]);
  if (long < 1) return "";
  const head = Math.min(9, long);
  return `<g class="ms-force" data-force="${name}"><path d="M${f1(from[0])} ${f1(from[1])}V${f1(y - down * head * 0.7)}"/><path class="ms-head" d="M${f1(x)} ${f1(y)}l-5 ${f1(-down * head)}h10z"/></g>`;
}

/** Everything that changes, at one moment. */
function draw(svg: SVGSVGElement, p: SpringFigureProps) {
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-${name}]`)!;
  const t = p.time();
  const x = t === null ? -p.pull : springMotion(p.spring, p.pull, t).x;
  const stretch = springStretch(p.spring, p.g);
  const length = (SPRING_SETUP.natural + stretch - x) * 1000;
  const eye = L.hook - length;
  const { back, front } = coil(L.hook, eye);
  // Stiffer wire is thicker.
  const wire = (1.1 + p.spring.stiffness / 32).toFixed(2);
  put(
    q("spring"),
    `<path class="ms-wire" data-behind="" style="stroke-width:${wire}" d="${back}"/>` +
      `<path class="ms-edge" style="stroke-width:${(Number(wire) + 1.2).toFixed(2)}" d="${front}"/>` +
      `<path class="ms-wire" style="stroke-width:${wire}" d="${front}"/>`,
  );
  const [a, b] = [at(HX, HY, L.eye), at(HX, HY, eye)];
  q("hanger").setAttribute("transform", `translate(0 ${(b[1] - a[1]).toFixed(2)})`);

  const discs = Math.round(p.spring.load / SPRING_SETUP.each) - 1;
  for (const el of svg.querySelectorAll<SVGGElement>("[data-disc]"))
    el.style.display = Number(el.dataset.disc) <= discs ? "" : "none";

  // The stem above the masses that are on, down to the topmost: the drawing's own starts above them all.
  const steel = pathOf([
    at(HX, HY, L.eye - L.stem + L.disc.n * L.disc.h + 1),
    at(HX, HY, L.eye - L.stem + discs * L.disc.h),
  ]);
  put(
    q("stem"),
    discs < L.disc.n
      ? `<path class="ms-edge" style="stroke-width:4.4;stroke-linecap:butt" d="${steel}"/><path class="ms-wire" style="stroke-width:3;stroke-linecap:butt" d="${steel}"/>`
      : "",
  );

  // The height of the pointer where the load hangs still.
  const rest = L.hook - (SPRING_SETUP.natural + stretch) * 1000 - 11;
  put(
    q("rest"),
    p.layers.rest
      ? `<path class="ms-rest" d="${pathOf([at(HX, HY - 34, rest), at(HX, HY + 80, rest)])}"/>`
      : "",
  );

  const floor = eye - L.stem;
  const middle = floor + Math.max(1, discs) * L.disc.h * 0.5;
  let forces = "";
  if (p.layers.forces) {
    const weight = p.spring.load * p.g;
    const pullUp = p.spring.stiffness * (stretch - x);
    const side = at(HX, HY - 34, middle);
    const upSide = at(HX, HY - 34, middle + 4);
    forces =
      arrow(side, [side[0], side[1] + weight * NEWTON], "weight") +
      arrow(upSide, [upSide[0], upSide[1] - pullUp * NEWTON], "spring");
  }
  put(q("forces"), forces);

  let over = "";
  if (p.layers.labels)
    for (const [group, letter] of Object.entries(p.letters)) {
      const anchor = (L.anchors as Record<string, readonly [number, number, number]>)[group];
      if (!anchor) continue;
      const lift = group === "hanger" ? eye - L.eye : 0;
      const [ax, ay] = at(anchor[0], anchor[1], anchor[2] + lift);
      over += `<path class="iso-line" data-tone="mid" d="M${f1(ax)} ${f1(ay)}h22"/><rect class="ms-letter-box" x="${f1(ax + 22)}" y="${f1(ay - 8)}" width="16" height="16"/><text class="ms-letter" x="${f1(ax + 30)}" y="${f1(ay + 4)}">${letter}</text>`;
    }
  put(q("over"), over);
}

export function SpringFigure(props: SpringFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const { pull, pullMax, pick, hear } = props;

  useLayoutEffect(() => {
    const host = stage.current;
    if (!host) return;
    // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline
    // once. It is generated by build.mjs from the kit (no user input reaches it).
    if (!host.querySelector("svg")) {
      host.innerHTML = SPRING_SVG;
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
    for (const el of svg.querySelectorAll<SVGGElement>(".ms-part"))
      el.toggleAttribute("data-picked", el.dataset.piece === pick);
  }, [pick]);

  const set = (metres: number) => props.onPull(clamp(metres, 0, pullMax));
  const drag = useRef<{ id: number; y: number; from: number; moved: boolean } | null>(null);
  const drop = (go: boolean) => {
    if (go && drag.current?.moved) props.onRelease();
    drag.current = null;
  };
  return (
    <div
      ref={stage}
      className="iso-stage ms-stage"
      tabIndex={0}
      role="slider"
      aria-orientation="vertical"
      aria-label={props.label}
      aria-valuemin={0}
      aria-valuemax={pullMax * 100}
      aria-valuenow={Number((pull * 100).toFixed(1))}
      aria-valuetext={props.valueText}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        drag.current = { id: e.pointerId, y: e.clientY, from: pull, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const scale = L.height / (stage.current?.getBoundingClientRect().height || 1);
        const unit = at(0, 0, 0)[1] - at(0, 0, 1)[1];
        const by = ((e.clientY - d.y) * scale) / unit / 1000;
        if (Math.abs(by) < 0.002 && !d.moved) return;
        d.moved = true;
        set(d.from + by);
      }}
      onPointerUp={() => drop(true)}
      onPointerCancel={() => drop(false)}
      onKeyDown={(e) => {
        const by = e.shiftKey ? 0.02 : 0.005;
        if (e.key === "ArrowDown" || e.key === "ArrowRight") set(pull + by);
        else if (e.key === "ArrowUp" || e.key === "ArrowLeft") set(pull - by);
        else if (e.key === "Home") set(0);
        else if (e.key === "End") set(pullMax);
        else if (e.key === " " || e.key === "Enter") props.onRelease();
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
