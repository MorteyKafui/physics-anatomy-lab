"use client";

/**
 * A metre rule on a knife edge, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/metre-rule/build.mjs, answering the model in @pa/physics. The static parts are the audited
 * drawing (art.ts); this layer draws what tilts or slides: the rule, the knife edge and its pointer,
 * the loads on their threads, and what is measured on them.
 *
 * It is controlled: the screen owns the set-up, and this reports what the visitor does to the
 * drawing (slides the stand or a load). Only the tilt is kept here, between one frame and the next.
 */
import type { Tilt } from "@pa/physics";
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, translateAlong, type Flat, type Projection } from "../sonometer/project";
import { RULE_LAYOUT as L, RULE_SVG } from "./art";

/** The bench in metres and kilograms, for the model: `below` is under the knife edge. */
export const METRE_RULE = {
  long: 1,
  wood: 0.12,
  below: L.rule.under / 400,
  /** Where a load's thread sits on the rule: on its top edge. */
  thread: (L.rule.under - L.rule.deep / 2) / 400,
  /** The brass plate screwed under one end of the weighted rule: its mark, cm. */
  plate: { mass: 0.04, at: 90, below: (L.rule.under + L.rule.deep / 2 + 3) / 400 },
  /** Where the pegs stop it, rad. */
  stop: (L.stop * Math.PI) / 180,
} as const;

export type RuleKind = "plain" | "weighted";
export interface Load {
  readonly grams: number;
  /** The mark on the rule it hangs from, cm. */
  readonly at: number;
}
type Two<T> = readonly [T, T];
type Three<T> = readonly [T, T, T];
type Which = 0 | 1 | 2;

export interface RuleFigureProps {
  readonly kind: RuleKind;
  /** The mark the knife edge is under, cm. */
  readonly pivot: number;
  /** Orange, blue and green. */
  readonly loads: Three<Load>;
  /** Each load's weight, N, and its moment about the knife edge, N cm to the right; then the rule's. */
  readonly weights: Three<number>;
  readonly moments: Three<number>;
  readonly own: { readonly weight: number; readonly moment: number };
  /** Two props hold the rule level, whatever hangs from it. */
  readonly held?: boolean;
  /** The blue load has no slabs to count: a plain block, the same size whatever it weighs. */
  readonly unmarked?: boolean;
  /** The mark the rule's own weight acts at, cm. */
  readonly centre: number;
  /** The tilt it will come to rest at, and the tilt some seconds after another. */
  readonly rest: number;
  readonly advance: (from: Tilt, seconds: number) => Tilt;
  /** How many times it has been pushed. */
  readonly pushes: number;
  readonly paused: boolean;
  readonly still: boolean;
  readonly layers: {
    readonly distances: boolean;
    readonly moments: boolean;
    readonly weights: boolean;
    readonly labels: boolean;
  };
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** The stand, then each load: each handle's name, and where it is in words. */
  readonly names: readonly [string, string, string, string];
  readonly words: readonly [string, string, string, string];
  readonly limits: { readonly pivot: Two<number>; readonly load: Two<number> };
  readonly onPivot: (cm: number) => void;
  readonly onLoad: (which: Which, cm: number) => void;
}

const P = L.P as unknown as Projection;
const { per, deep, thick, under } = L.rule;
const f1 = (v: number) => v.toFixed(1);
/** To the right, toward the viewer, and up. */
const at = (u: number, x: number, z: number): Flat => iso([x, -u, z], P);
const quad = (points: Flat[]) => pathOf(points, true);
const LOADS = ["orange", "blue", "green"] as const;
const EACH: readonly Which[] = [0, 1, 2];
/** A push, rad/s: enough to rock it well clear of its pegs. */
const PUSH = 0.12;

/** The rule level, with its middle over the drawing's middle: moved and turned from there. */
function ruleArt(kind: RuleKind): string {
  const [x0, x1] = [-thick / 2, thick / 2];
  const [top, foot] = [L.knife - under + deep / 2, L.knife - under - deep / 2];
  const half = 50 * per;
  const box = ([u0, u1]: Two<number>, [a, b]: Two<number>, [z0, z1]: Two<number>, cls: string) =>
    `<path class="${cls}" data-side="end" d="${quad([at(u0, a, z0), at(u0, b, z0), at(u0, b, z1), at(u0, a, z1)])}"/>` +
    `<path class="${cls}" data-side="top" d="${quad([at(u0, a, z1), at(u1, a, z1), at(u1, b, z1), at(u0, b, z1)])}"/>` +
    `<path class="${cls}" data-side="front" d="${quad([at(u0, b, z0), at(u1, b, z0), at(u1, b, z1), at(u0, b, z1)])}"/>`;
  let [fine, bold, words] = ["", "", ""];
  for (let cm = 0; cm <= 100; cm++) {
    const u = cm * per - half;
    const down = cm % 10 === 0 ? 3.6 : cm % 5 === 0 ? 2.8 : 1.7;
    const d = pathOf([at(u, x1, top), at(u, x1, top - down)]);
    if (cm % 10 === 0) bold += d;
    else fine += d;
    if (cm % 10 === 0 && cm > 0 && cm < 100) {
      const [x, y] = at(u, x1, foot + 1.3);
      words += `<text class="ru-number" x="${f1(x)}" y="${f1(y)}">${cm}</text>`;
    }
  }
  const plate = (METRE_RULE.plate.at - 50) * per;
  const screws = [-4, 4].map((d) => at(plate + d, 3, foot - 3));
  return (
    box([-half, half], [x0, x1], [foot, top], "ru-wood") +
    `<path class="ru-scale" d="${fine}"/><path class="ru-scale" data-bold="" d="${bold}"/>${words}` +
    (kind === "weighted"
      ? box([plate - 7, plate + 7], [-3, 3], [foot - 6, foot], "ru-brass") +
        `<path class="ru-screws" d="${screws.map(([x, y]) => `M${f1(x)} ${f1(y)}h0`).join("")}"/>`
      : "")
  );
}

/** The matrix that takes the level drawing to where the rule is now. */
function placed(pivot: number, tilt: number): string {
  const [o, right, up] = [at(0, 0, 0), at(1, 0, 0), at(0, 0, 1)];
  const U: Flat = [right[0] - o[0], right[1] - o[1]];
  const V: Flat = [up[0] - o[0], up[1] - o[1]];
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  // Where one step along the rule, and one step up across it, now go on the page.
  const A: Flat = [c * U[0] - s * V[0], c * U[1] - s * V[1]];
  const Q: Flat = [s * U[0] + c * V[0], s * U[1] + c * V[1]];
  const det = U[0] * V[1] - U[1] * V[0];
  const a = (A[0] * V[1] - Q[0] * U[1]) / det;
  const b = (A[1] * V[1] - Q[1] * U[1]) / det;
  const c2 = (Q[0] * U[0] - A[0] * V[0]) / det;
  const d = (Q[1] * U[0] - A[1] * V[0]) / det;
  // The mark at the knife edge stays on it.
  const u = (pivot - 50) * per;
  const [x, y] = at(u, 0, L.knife);
  const n = (v: number) => v.toFixed(5);
  return `matrix(${n(a)} ${n(b)} ${n(c2)} ${n(d)} ${f1(x - a * x - c2 * y)} ${f1(y - b * x - d * y)})`;
}

/** A point of the rule: a mark on it, how far below the knife edge, and toward the viewer. */
const onRule = (pivot: number, tilt: number, mark: number, below: number, x = 0): Flat => {
  const [u, z] = spot(pivot, tilt, mark, below);
  return at(u, x, z);
};
function spot(pivot: number, tilt: number, mark: number, below: number): Two<number> {
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const along = (mark - pivot) * per;
  return [(pivot - 50) * per + along * c - below * s, L.knife - along * s - below * c];
}

/** The knife edge through the rule, and the clip that holds the rule to it. */
function knifeArt(pivot: number, tilt: number): string {
  const p = (along: number, below: number, x: number) =>
    onRule(pivot, tilt, pivot + along / per, below, x);
  const [near, far] = [14, -14];
  const foot = under + deep / 2;
  const face = [
    p(-4.2, -2.4, 2.2),
    p(4.2, -2.4, 2.2),
    p(4.2, foot + 1.6, 2.2),
    p(-4.2, foot + 1.6, 2.2),
  ];
  return (
    `<path class="ru-steel" data-side="top" d="${quad([p(-4.2, -2.4, -2.2), p(4.2, -2.4, -2.2), p(4.2, -2.4, 2.2), p(-4.2, -2.4, 2.2)])}"/>` +
    `<path class="ru-steel" data-side="front" d="${quad(face)}"/>` +
    `<path class="ru-knife" data-side="top" d="${quad([p(-2.6, -4.4, far), p(2.6, -4.4, far), p(2.6, -4.4, near), p(-2.6, -4.4, near)])}"/>` +
    `<path class="ru-knife" data-side="front" d="${quad([p(-2.6, -4.4, near), p(2.6, -4.4, near), p(0, 0, near)])}"/>`
  );
}
function pointerArt(pivot: number, tilt: number): string {
  const { long, x } = L.pointer;
  const p = (along: number, below: number) => onRule(pivot, tilt, pivot + along / per, below, x);
  const [hx, hy] = p(0, -1.6);
  return (
    `<path class="ru-pointer" d="${quad([p(-1.1, 0), p(1.1, 0), p(0, long)])}"/>` +
    `<circle class="ru-hub" cx="${f1(hx)}" cy="${f1(hy)}" r="2.6"/>`
  );
}

/** How far under the rule a load hangs, its radius, and how high it stands for each 10 g slab. */
const [THREAD, ROUND, SLAB] = [15, 8.4, 1.5];
/** The middle of a load's top, for a handle. */
const loadAt = (p: RuleFigureProps, tilt: number, i: Which) =>
  spot(p.pivot, tilt, p.loads[i].at, under - deep / 2);

/** What an unmarked load is drawn as heavy as, g. */
const PLAIN = 120;
const drawnGrams = (p: RuleFigureProps, i: Which) =>
  p.unmarked && i === 1 ? PLAIN : p.loads[i].grams;

function loadArt(p: RuleFigureProps, tilt: number, i: Which): string {
  if (!p.loads[i].grams) return "";
  const plain = Boolean(p.unmarked) && i === 1;
  const grams = drawnGrams(p, i);
  const [u, z] = loadAt(p, tilt, i);
  const top = z - deep - THREAD;
  const high = (grams / 10) * SLAB;
  const ring = (h: number, from: number, to: number) =>
    Array.from({ length: 13 }, (_, n) => {
      const a = ((from + ((to - from) * n) / 12) * Math.PI) / 180;
      return at(u + ROUND * Math.cos(a), ROUND * Math.sin(a), h);
    });
  let [fine, bold] = ["", ""];
  for (let n = 1; !plain && n < grams / 10; n++) {
    const d = pathOf(ring(top - n * SLAB, 0, 180));
    if (n % 5 === 0) bold += d;
    else fine += d;
  }
  const knot = at(u, 0, z - deep - 5);
  const x = thick / 2 + 0.3;
  return (
    // A loop of thread over the rule, a hook, and a stack of 10 g slabs.
    `<path class="ru-thread" d="${pathOf([at(u - 1.1, x, z), knot, at(u + 1.1, x, z)])}${pathOf([at(u - 1.1, -x, z), at(u - 1.1, x, z)])}${pathOf([at(u + 1.1, -x, z), at(u + 1.1, x, z)])}${pathOf([knot, at(u, 0, top)])}"/>` +
    `<path class="ru-load" data-of="${LOADS[i]}" d="${pathOf([...ring(top, 180, 0), ...ring(top - high, 0, 180)], true)}"/>` +
    `<path class="ru-slabs" d="${fine}"/><path class="ru-slabs" data-bold="" d="${bold}"/>` +
    `<path class="ru-load-top" data-of="${LOADS[i]}" d="${quad([...ring(top, 0, 180), ...ring(top, 180, 360)])}"/>` +
    `<path class="ru-hook" d="${pathOf([at(u, 0, top), at(u, 0, top + 4)])}"/>` +
    (plain ? say(at(u, ROUND, top - high / 2 - 2.4), "blank", "?") : "")
  );
}

function arrow(from: Flat, to: Flat, of: string) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  if (long < 3) return "";
  const [ux, uy] = [dx / long, dy / long];
  const head = Math.min(7, long);
  const neck: Flat = [to[0] - ux * head, to[1] - uy * head];
  return `<g class="ru-arrow" data-of="${of}"><path d="${pathOf([from, neck])}"/><path class="ru-head" d="${pathOf([to, [neck[0] - uy * 4, neck[1] + ux * 4], [neck[0] + uy * 4, neck[1] - ux * 4]], true)}"/></g>`;
}
const say = ([x, y]: Flat, of: string, text: string, anchor = "middle") =>
  `<text class="ru-value" data-of="${of}" text-anchor="${anchor}" x="${f1(x)}" y="${f1(y)}">${text}</text>`;

/** Heights of what is measured, over the highest the rule's end can go. */
const [DISTANCES, MOMENTS] = [150, 176];
/** Pixels for each newton of weight. */
const PER_NEWTON = 24;

function distances(p: RuleFigureProps, tilt: number): string {
  const knife = (p.pivot - 50) * per;
  const on = EACH.filter((i) => p.loads[i].grams > 0);
  const side = (i: Which) => Math.sign(p.loads[i].at - p.pivot);
  let out = `<path class="ru-drop" d="${pathOf([at(knife, 0, L.knife + 5), at(knife, 0, DISTANCES + 4)])}"/>`;
  for (const i of on) {
    // One under another where more than one hangs on that side.
    const z = DISTANCES - 21 * on.filter((j) => j < i && side(j) === side(i)).length;
    const [u, high] = loadAt(p, tilt, i);
    const [a, b] = [at(knife, 0, z), at(u, 0, z)];
    const cm = Math.abs(p.loads[i].at - p.pivot);
    if (cm < 0.05) continue;
    out +=
      `<path class="ru-drop" d="${pathOf([at(u, 0, high), at(u, 0, z + 4)])}"/>` +
      `<path class="ru-span" data-of="${LOADS[i]}" d="${pathOf([a, b])}"/>` +
      say([(a[0] + b[0]) / 2, a[1] - 5], LOADS[i], `${cm.toFixed(1)} cm`);
  }
  return out;
}

/** What turns it left and what turns it right, each as a bar, end to end. */
function moments(p: RuleFigureProps): string {
  const [mx, my] = at(0, 0, MOMENTS);
  const all = [
    ["orange", p.moments[0]],
    ["blue", p.moments[1]],
    ["green", p.moments[2]],
    ["rule", p.own.moment],
  ] as const;
  const total = (way: 1 | -1) =>
    all.reduce((sum, [, m]) => sum + (m * way > 0 ? Math.abs(m) : 0), 0);
  const scale = Math.min(4, 270 / Math.max(total(1), total(-1), 1));
  let out = "";
  for (const way of [-1, 1] as const) {
    let from = 0;
    for (const [of, m] of all) {
      if (m * way <= 0.005) continue;
      const long = Math.abs(m) * scale;
      const x = way > 0 ? mx + from : mx - from - long;
      out += `<rect class="ru-bar" data-of="${of}" x="${f1(x)}" y="${f1(my - 7)}" width="${f1(long)}" height="14"/>`;
      from += long;
    }
    out += say(
      [mx + way * (from + 6), my + 5],
      "all",
      `${total(way).toFixed(1)} N cm`,
      way > 0 ? "start" : "end",
    );
  }
  return `${out}<path class="ru-zero" d="M${f1(mx)} ${f1(my - 11)}v22"/>`;
}

function weights(p: RuleFigureProps, tilt: number): string {
  let out = "";
  for (const i of EACH) {
    if (!p.loads[i].grams) continue;
    const [u, z] = loadAt(p, tilt, i);
    const from = at(u, ROUND, z - deep - THREAD - 2);
    const to: Flat = [from[0], from[1] + p.weights[i] * PER_NEWTON];
    // Under the arrow and the load, whichever ends lower.
    const foot = at(u, ROUND, z - deep - THREAD - (drawnGrams(p, i) / 10) * SLAB)[1];
    out +=
      arrow(from, to, "force") +
      say([from[0], Math.max(foot, to[1]) + 16], "force", `${p.weights[i].toFixed(2)} N`);
  }
  // The rule's own has no number: weighing it is one of the things to find.
  const from = onRule(p.pivot, tilt, p.centre, under, thick);
  return (
    out +
    arrow(from, [from[0], from[1] + p.own.weight * PER_NEWTON], "force") +
    `<circle class="ru-centre" cx="${f1(from[0])}" cy="${f1(from[1])}" r="4"/>`
  );
}

function draw(host: HTMLElement, p: RuleFigureProps, tilt: number) {
  const svg = host.querySelector("svg")!;
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-draw="${name}"]`)!;
  const rule = q("rule");
  // Its shape is drawn once; at a frame it is only turned.
  if (rule.dataset.shape !== p.kind) {
    rule.innerHTML = ruleArt(p.kind);
    rule.dataset.shape = p.kind;
  }
  rule.setAttribute("transform", placed(p.pivot, tilt));
  svg.dataset.tilt = ((tilt * 180) / Math.PI).toFixed(2);
  const slid = translateAlong(P, [0, -(p.pivot - 50) * per, 0]);
  for (const el of svg.querySelectorAll("[data-slides]")) el.setAttribute("transform", slid);
  q("knife").innerHTML = knifeArt(p.pivot, tilt);
  q("pointer").innerHTML = pointerArt(p.pivot, tilt);

  const spots: Flat[] = [at((p.pivot - 50) * per, 24, 14)];
  svg.toggleAttribute("data-held", Boolean(p.held));
  for (const i of EACH) {
    q(LOADS[i]).innerHTML = loadArt(p, tilt, i);
    const [u, z] = loadAt(p, tilt, i);
    spots.push(at(u, 0, z - deep - THREAD - (drawnGrams(p, i) / 20) * SLAB));
  }
  spots.forEach(([x, y], i) => {
    const handle = host.querySelector<HTMLElement>(`[data-handle="${i}"]`);
    if (!handle) return;
    handle.style.left = `${((x / L.width) * 100).toFixed(2)}%`;
    handle.style.top = `${((y / L.height) * 100).toFixed(2)}%`;
  });

  let over = "";
  if (p.layers.weights) over += weights(p, tilt);
  if (p.layers.distances) over += distances(p, tilt);
  if (p.layers.moments) over += moments(p);
  if (p.layers.labels) {
    const [stand, orange, blue, green] = spots as [Flat, Flat, Flat, Flat];
    const places: Record<string, Flat | false> = {
      rule: onRule(p.pivot, tilt, p.pivot < 50 ? 97 : 3, under),
      stand: [stand[0] + 34, stand[1]],
      orange: p.loads[0].grams > 0 && [orange[0] - 12, orange[1]],
      blue: p.loads[1].grams > 0 && [blue[0] + 12, blue[1]],
      green: p.loads[2].grams > 0 && [green[0] + 12, green[1]],
    };
    for (const [group, letter] of Object.entries(p.letters)) {
      const place = places[group];
      if (!place) continue;
      const [ax, ay] = place;
      const ty = ay - 26;
      over += `<path class="iso-line" data-tone="mid" d="${pathOf([
        [ax, ay],
        [ax, ty + 7],
      ])}"/><rect class="ru-letter-box" x="${f1(ax - 7)}" y="${f1(ty - 7)}" width="14" height="14"/><text class="ru-letter" x="${f1(ax)}" y="${f1(ty + 3.6)}">${letter}</text>`;
    }
  }
  svg.querySelector("[data-over]")!.innerHTML = over;
}

export function RuleFigure(props: RuleFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const tilt = useRef<Tilt>({ angle: 0, rate: 0 });
  const { pick, pushes, paused, still, advance, rest, held } = props;

  useLayoutEffect(() => {
    latest.current = props;
    const host = art.current;
    if (!host || !stage.current) return;
    // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline
    // once. It is generated by build.mjs from the kit (no user input reaches it).
    if (!host.querySelector("svg")) {
      host.innerHTML = RULE_SVG;
      const over = document.createElementNS("http://www.w3.org/2000/svg", "g");
      over.setAttribute("data-over", "");
      over.setAttribute("aria-hidden", "true");
      host.querySelector("svg")!.appendChild(over);
    }
    const end = props.held ? 0 : Math.max(-METRE_RULE.stop, Math.min(METRE_RULE.stop, props.rest));
    if (props.still) tilt.current = { angle: end, rate: 0 };
    draw(stage.current, props, tilt.current.angle);
  });

  const pushed = useRef(pushes);
  // It swings until it has come to rest, and starts again when anything changes.
  useEffect(() => {
    if (pushed.current !== pushes) {
      pushed.current = pushes;
      // Away from the peg it lies on, if it lies on one.
      const way = tilt.current.angle > 0.01 ? -1 : 1;
      tilt.current = { ...tilt.current, rate: tilt.current.rate + way * PUSH };
    }
    if (still || (paused && !held)) return;
    const end = held ? 0 : Math.max(-METRE_RULE.stop, Math.min(METRE_RULE.stop, rest));
    let [frame, before] = [0, 0];
    const tick = (now: number) => {
      const seconds = before ? Math.min(0.05, (now - before) / 1000) : 0;
      before = now;
      // Lifted on to its props, it comes level at once and smoothly; otherwise it swings.
      tilt.current = held
        ? { angle: tilt.current.angle * Math.exp(-seconds / 0.09), rate: 0 }
        : advance(tilt.current, seconds);
      const { angle, rate } = tilt.current;
      const done = Math.abs(angle - end) < 2e-4 && Math.abs(rate) < 1e-3;
      if (done) tilt.current = { angle: end, rate: 0 };
      if (stage.current) draw(stage.current, latest.current, tilt.current.angle);
      if (!done) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [advance, rest, pushes, paused, still, held]);

  // Choosing a legend entry picks its part out.
  useEffect(() => {
    const svg = art.current?.querySelector("svg");
    if (!svg) return;
    svg.toggleAttribute("data-pick", pick !== null);
    for (const el of svg.querySelectorAll<SVGGElement>(".ru-part"))
      el.toggleAttribute("data-picked", el.dataset.piece === pick);
  }, [pick]);

  const places = [props.pivot, ...props.loads.map((l) => l.at)];
  const set = (i: number, cm: number) => {
    const [lo, hi] = i ? props.limits.load : props.limits.pivot;
    const to = Math.min(hi, Math.max(lo, cm));
    if (i) props.onLoad((i - 1) as Which, to);
    else props.onPivot(to);
  };
  const drag = useRef<{ id: number; x: number; from: number } | null>(null);
  return (
    <div
      ref={stage}
      className="iso-stage ru-stage"
      role="group"
      aria-label={props.label}
      // Sized from the start, so nothing moves when the drawing is put in.
      style={
        { aspectRatio: `${L.width} / ${L.height}`, "--iso-ar": L.width / L.height } as CSSProperties
      }
    >
      <div ref={art} />
      {places.map((place, i) =>
        i && !props.loads[i - 1]!.grams ? null : (
          <div
            key={i}
            data-handle={i}
            className="ru-handle"
            tabIndex={0}
            role="slider"
            aria-label={props.names[i]}
            aria-valuemin={(i ? props.limits.load : props.limits.pivot)[0]}
            aria-valuemax={(i ? props.limits.load : props.limits.pivot)[1]}
            aria-valuenow={place}
            aria-valuetext={props.words[i]}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              drag.current = { id: e.pointerId, x: e.clientX, from: place };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || d.id !== e.pointerId || Math.abs(e.clientX - d.x) < 3) return;
              const scale = L.width / (stage.current?.getBoundingClientRect().width || 1);
              const perCm = at(per, 0, 0)[0] - at(0, 0, 0)[0];
              // By hand and by the arrow keys it goes in half centimetres; the panel goes in millimetres.
              set(i, Math.round((d.from + ((e.clientX - d.x) * scale) / perCm) * 2) / 2);
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onKeyDown={(e) => {
              const by = e.shiftKey ? 5 : 0.5;
              if (e.key === "ArrowRight" || e.key === "ArrowUp") set(i, place + by);
              else if (e.key === "ArrowLeft" || e.key === "ArrowDown") set(i, place - by);
              else if (e.key === "Home") set(i, -Infinity);
              else if (e.key === "End") set(i, Infinity);
              else return;
              e.preventDefault();
            }}
          />
        ),
      )}
    </div>
  );
}
