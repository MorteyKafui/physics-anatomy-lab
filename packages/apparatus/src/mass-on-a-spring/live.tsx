"use client";

/**
 * A load on a spring, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/mass-on-a-spring/build.mjs, bouncing by the model in @pa/physics. The static parts are the
 * audited drawing (art.ts); this layer draws the spring at its length, moves the hanger with it, and
 * shows the masses that are on, where the load hangs still, how far the spring has stretched, and
 * the load's forces, velocity and acceleration as arrows.
 *
 * It keeps no clock: the screen's run clock tells it each moment (`hear`), so the graph shows the same
 * one. It reports what the visitor does: drag the masses down and let go.
 */
import {
  springFollows,
  springMotion,
  springPull,
  springStretch,
  type LoadedSpring,
  type SpringJoin,
} from "@pa/physics";
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { SPRING_LAYOUT as L, SPRING_SVG } from "./art";

/** What holds the load back besides the air: a strip its magnet passes, near or a little way off. */
export type SpringBrake = "none" | "far" | "near";

export interface SpringFigureProps {
  /** The one spring that all of them together make. */
  readonly spring: LoadedSpring;
  /** One spring, or two alike end to end or side by side. */
  readonly join: SpringJoin;
  readonly brake: SpringBrake;
  /** An unmarked can hangs in place of the slotted masses. */
  readonly can: boolean;
  /** Acceleration of free fall where the bench stands, m/s². */
  readonly g: number;
  /** How far below its rest the load is held, m. */
  readonly pull: number;
  /** The moment to draw: seconds since it was let go, or null while it is held. */
  readonly time: () => number | null;
  /** Calls back at every moment that has to be drawn; returns how to stop. */
  readonly hear: (draw: () => void) => () => void;
  readonly layers: {
    readonly rest: boolean;
    readonly stretch: boolean;
    readonly forces: boolean;
    readonly velocity: boolean;
    readonly acceleration: boolean;
    readonly labels: boolean;
  };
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
  /** From the hook to where the load's eye can be before its foot is on the stand's, m. */
  room: (L.hook - L.base - L.stem - L.disc.base) / 1000,
} as const;

const P = L.P as unknown as Projection;
const [HX, HY] = L.hang;
const at = (x: number, y: number, z: number): Flat => iso([x, y, z], P);
const f1 = (v: number) => v.toFixed(1);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const RADIUS = 9;
const LOOP = 9;
/** Units of drawing for a newton, and for the most a velocity or an acceleration can be. */
const NEWTON = 20;
const FASTEST = 130;
/** Clear of the rule on one side and the strip on the other, across the drawing. */
const CLEAR = { stretch: -78, velocity: -106, acceleration: -132, forces: 66 };
/** How far each of two springs side by side is from the middle, across the drawing. */
const ASIDE = 13;
/** How far back the strip is slid for the weaker drag, mm. */
const BACK = 12;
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

/**
 * The coil from its top loop to its bottom one: the halves behind the axis, and those in front.
 * `aside` moves the coil across the drawing, with its two ends still on the hook and the eye.
 */
function coil(top: number, bottom: number, aside = 0) {
  const [from, to] = [top - LOOP, bottom + LOOP];
  const spot = (i: number) =>
    `${aside ? f1(Number(COIL[i]!.x) + aside) : COIL[i]!.x} ${f1(COIL[i]!.y + (from + ((to - from) * i) / TOTAL) * RISE)}`;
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
  front += aside
    ? `M${up(top)}L${spot(0)}M${spot(TOTAL)}L${up(bottom)}`
    : `M${up(top)}L${up(from + 2)}L${spot(0)}M${spot(TOTAL)}L${up(to - 2)}L${up(bottom)}`;
  return { back, front };
}

/** Puts a drawing in only when it is another one: most of what stands still stays as it is. */
const shown = new WeakMap<Element, string>();
function put(el: Element, html: string) {
  if (shown.get(el) === html) return;
  shown.set(el, html);
  el.innerHTML = html;
}

/** An upright arrow, with its letter past its tip. */
function arrow(from: Flat, to: Flat, name: string, letter: string) {
  const down = Math.sign(to[1] - from[1]) || 1;
  const [x, y] = to;
  const long = Math.abs(to[1] - from[1]);
  if (long < 1) return "";
  const head = Math.min(12, long);
  return `<g class="ms-force" data-force="${name}"><path d="M${f1(from[0])} ${f1(from[1])}V${f1(y - down * head * 0.7)}"/><path class="ms-head" d="M${f1(x)} ${f1(y)}l-6.5 ${f1(-down * head)}h13z"/><text class="ms-name" x="${f1(x)}" y="${f1(y + (down > 0 ? 21 : -7))}">${letter}</text></g>`;
}

/** Everything that changes, at one moment. */
function draw(svg: SVGSVGElement, p: SpringFigureProps) {
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-${name}]`)!;
  const t = p.time();
  const now = springMotion(p.spring, p.pull, t ?? 0);
  const { x } = now;
  const stretch = springStretch(p.spring, p.g);
  const natural = SPRING_SETUP.natural * (p.join === "series" ? 2 : 1);
  const eye = L.hook - (natural + stretch - x) * 1000;
  let coils = [coil(L.hook, eye)];
  if (p.join === "parallel") coils = [coil(L.hook, eye, -ASIDE), coil(L.hook, eye, ASIDE)];
  else if (p.join === "series") {
    // The upper one carries the lower one too, so they meet a little under half way.
    const met = natural / 2 + springStretch(p.spring, p.g, 0.5) - x * springFollows(p.spring, 0.5);
    coils = [coil(L.hook, L.hook - met * 1000), coil(L.hook - met * 1000, eye)];
  }
  const back = coils.map((c) => c.back).join("");
  const front = coils.map((c) => c.front).join("");
  // Stiffer wire is thicker.
  const own = p.spring.stiffness * (p.join === "series" ? 2 : p.join === "parallel" ? 0.5 : 1);
  const wire = (1.1 + own / 32).toFixed(2);
  put(
    q("spring"),
    `<path class="ms-wire" data-behind="" style="stroke-width:${wire}" d="${back}"/>` +
      `<path class="ms-edge" style="stroke-width:${(Number(wire) + 1.2).toFixed(2)}" d="${front}"/>` +
      `<path class="ms-wire" style="stroke-width:${wire}" d="${front}"/>`,
  );
  const [a, b] = [at(HX, HY, L.eye), at(HX, HY, eye)];
  q("hanger").setAttribute("transform", `translate(0 ${(b[1] - a[1]).toFixed(2)})`);

  // The can is as tall as so many slotted masses, and hides none of them: they are off.
  const discs = p.can ? L.can.discs : Math.round(p.spring.load / SPRING_SETUP.each) - 1;
  for (const el of svg.querySelectorAll<SVGGElement>("[data-disc]"))
    el.style.display = !p.can && Number(el.dataset.disc) <= discs ? "" : "none";
  q("can").style.display = p.can ? "" : "none";
  for (const part of ["brake", "magnet"])
    svg.querySelector<SVGGElement>(`[data-piece="${part}"]`)!.style.display =
      p.brake === "none" ? "none" : "";
  const [far, near] = [at(0, p.brake === "far" ? -BACK : 0, 0), at(0, 0, 0)];
  svg
    .querySelector('[data-piece="brake"]')!
    .setAttribute("transform", `translate(${f1(far[0] - near[0])} ${f1(far[1] - near[1])})`);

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
  const rest = L.hook - (natural + stretch) * 1000 - 11;
  let marks = "";
  if (p.layers.rest)
    marks += `<path class="ms-rest" d="${pathOf([at(HX, HY - 34, rest), at(HX, HY + 80, rest)])}"/>`;
  if (p.layers.stretch) {
    // Where the pointer would be with nothing on the spring, and how far down it is from there.
    const none = L.hook - natural * 1000 - 11;
    const along = at(HX, HY, 0)[0] + CLEAR.stretch;
    const from: Flat = [along, at(HX, HY + 80, none)[1]];
    const to: Flat = [along, at(HX, HY + 80, eye - 11)[1]];
    const long = to[1] - from[1];
    const tip = (y: number, way: number) =>
      `<path class="ms-tip" d="M${f1(from[0])} ${f1(y)}l-3.5 ${way * 7}h7z"/>`;
    marks +=
      `<path class="ms-none" d="${pathOf([at(HX, HY - 34, none), at(HX, HY + 80, none), from])}"/>` +
      `<path class="ms-none" d="${pathOf([at(HX, HY + 80, eye - 11), to])}"/>` +
      (Math.abs(long) > 16
        ? `<path class="ms-span" d="M${f1(from[0])} ${f1(from[1])}V${f1(to[1])}"/>${tip(from[1], Math.sign(long))}${tip(to[1], -Math.sign(long))}`
        : "") +
      `<text class="ms-name" data-stretch="" style="text-anchor:start" x="${f1(from[0] - 18)}" y="${f1((from[1] + to[1]) / 2 + 6)}">x</text>`;
  }
  put(q("rest"), marks);

  const floor = eye - L.stem;
  const middle = floor + Math.max(1, discs) * L.disc.h * 0.5;
  let forces = "";
  if (p.layers.forces) {
    const weight = p.spring.load * p.g;
    const pullUp = springPull(p.spring, p.g, now);
    const [mx, my] = at(HX, HY, middle);
    const side = mx + CLEAR.forces;
    forces =
      `<path class="ms-reach" d="M${f1(mx + 22)} ${f1(my)}H${f1(side + 8)}"/>` +
      arrow([side, my + 2], [side, my + 2 + weight * NEWTON], "weight", "mg") +
      arrow([side, my - 2], [side, my - 2 - pullUp * NEWTON], "spring", "F");
  }
  // Beside the load, the other way from the forces. The longest each can be is for the most it can
  // be pulled, so a gentler pull has shorter arrows.
  const fastest = (p.pullMax * p.spring.stiffness) / p.spring.load;
  const quick = Math.sqrt(fastest * p.pullMax);
  const beside = at(HX, HY, middle);
  const shows = [
    ["velocity", "v", now.v / quick],
    ["acceleration", "a", now.a / fastest],
  ] as const;
  for (const [name, letter, share] of shows)
    if (p.layers[name]) {
      const foot: Flat = [beside[0] + CLEAR[name], beside[1]];
      forces += arrow(foot, [foot[0], foot[1] - share * FASTEST], name, letter);
    }
  put(q("forces"), forces);

  let over = "";
  if (p.layers.labels)
    for (const [group, letter] of Object.entries(p.letters)) {
      if (group === "brake" && p.brake === "none") continue;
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
