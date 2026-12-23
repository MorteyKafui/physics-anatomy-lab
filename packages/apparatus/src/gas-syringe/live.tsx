"use client";

/**
 * Air in a syringe, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/gas-syringe/build.mjs, answering the model in @pa/physics. The static parts are the audited
 * drawing (art.ts); this layer draws what is clear or moves: the barrel and its water jacket, the
 * gas, the plunger, the gauge's needle and the heater's number.
 *
 * It is controlled: the screen owns the set-up, and this reports what the visitor does to the
 * drawing (drags the plunger, presses the keys).
 */
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { SYRINGE_LAYOUT as L, SYRINGE_SVG } from "./art";

export interface SyringeFigureProps {
  /** The gas's volume, ml, its temperature, °C, and its pressure, kPa. */
  readonly volume: number;
  readonly celsius: number;
  readonly pressure: number;
  readonly layers: { readonly labels: boolean };
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  readonly valueText: string;
  readonly onVolume: (ml: number) => void;
  /** Space or Enter: open the tap to the room. */
  readonly onTap: () => void;
}

/** What the syringe holds, ml, and the barrel's inner radius, m. */
export const SYRINGE = {
  least: 20,
  most: 60,
  radius: L.barrel.r / 1000,
  gauge: L.gauge.most,
} as const;

const P = L.P as unknown as Projection;
const at = (u: number, x: number, z: number): Flat => iso([x, -u, z], P);
const f1 = (v: number) => v.toFixed(1);
const text = ([x, y]: Flat) => `${f1(x)} ${f1(y)}`;
const Z = L.axis;
const [PISTON, ROD, THUMB] = [9, 92, 4];
/** Where the plunger's face is for a volume. */
const faceAt = (ml: number) => L.barrel.u0 + ml * L.barrel.perMl;

/** A place on a round of radius r about the axis; 0 is toward the viewer and 90 is up. */
const round = (u: number, r: number, deg: number): Flat => {
  const a = (deg * Math.PI) / 180;
  return at(u, r * Math.cos(a), Z + r * Math.sin(a));
};
const [A0, A1] = [at(0, 0, Z), at(1, 0, Z)];
const AXLE: Flat = [A1[0] - A0[0], A1[1] - A0[1]];
/** The two places on a round where its outline runs along the axis. */
const EDGE = (() => {
  let [best, far] = [0, -Infinity];
  for (let d = 0; d < 360; d += 0.5) {
    const p = round(0, 1, d);
    const off = AXLE[0] * (p[1] - A0[1]) - AXLE[1] * (p[0] - A0[0]);
    if (off > far) [best, far] = [d, off];
  }
  return best;
})();
const arc = (u: number, r: number, from: number, to: number) =>
  Array.from({ length: 19 }, (_, i) => round(u, r, from + ((to - from) * i) / 18));
/** The outline of a length of cylinder on the axis, and the near end's rim. */
const body = (u0: number, u1: number, r: number) =>
  pathOf([...arc(u0, r, EDGE + 180, EDGE + 360), ...arc(u1, r, EDGE, EDGE + 180)], true);
const disc = (u: number, r: number) => pathOf(arc(u, r, 0, 342), true);

/** A shade across the cylinder, lit from above: used by name, for a radius. */
function shade(id: string, r: number, stops: readonly (readonly [number, string, number?])[]) {
  const [a, b] = [round(0, r, EDGE), round(0, r, EDGE + 180)];
  // The way straight across the axis on the page.
  const long = Math.hypot(...AXLE);
  const n: Flat = [-AXLE[1] / long, AXLE[0] / long];
  const half = ((a[0] - b[0]) * n[0] + (a[1] - b[1]) * n[1]) / 2;
  const up = half < 0 ? half : -half;
  const [x, y] = A0;
  return (
    `<linearGradient id="gs-${id}" gradientUnits="userSpaceOnUse" x1="${f1(x + n[0] * up)}" y1="${f1(y + n[1] * up)}" x2="${f1(x - n[0] * up)}" y2="${f1(y - n[1] * up)}">` +
    stops
      .map(([o, c, q = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${q}"/>`)
      .join("") +
    `</linearGradient>`
  );
}
const DEFS =
  `<defs>` +
  shade("steel", 5, [
    [0, "#f4f6f8"],
    [0.35, "#c3c9cf"],
    [1, "#6f777f"],
  ]) +
  shade("rubber", L.barrel.r, [
    [0, "#5a5d63"],
    [0.4, "#33353a"],
    [1, "#17181b"],
  ]) +
  shade("glass", L.barrel.r + L.barrel.wall, [
    [0, "#ffffff", 0.55],
    [0.16, "#e8f6fb", 0.16],
    [0.6, "#bfe3ee", 0.08],
    [1, "#4c7f92", 0.4],
  ]) +
  shade("water", L.jacket.r, [
    [0, "#ffffff", 0.42],
    [0.12, "#a9dcee", 0.2],
    [0.6, "#6bb7d2", 0.16],
    [1, "#2c6f8c", 0.42],
  ]) +
  `</defs>`;

/** The printed scale on the barrel, every 5 ml, with numbers every 20. */
const SCALE = (() => {
  let [ticks, words] = ["", ""];
  const r = L.barrel.r + L.barrel.wall;
  for (let ml = 0; ml <= SYRINGE.most; ml += 5) {
    const u = faceAt(ml);
    ticks += pathOf(arc(u, r, 48, ml % 20 === 0 ? 8 : ml % 10 === 0 ? 20 : 32));
    if (ml % 20 === 0 && ml > 0) {
      const [x, y] = round(u, r, -14);
      words += `<text class="gs-scale-number" x="${f1(x)}" y="${f1(y + 3)}">${ml}</text>`;
    }
  }
  return `<path class="gs-scale" d="${ticks}"/>${words}`;
})();

/** Hoses from the heater up to the jacket, one near each end. */
const HOSES = L.ports
  .map(([u, x, z], i) => {
    const to = L.jacket.u0 + (i ? 96 : 26);
    const [a, b] = [at(u, x, z), round(to, L.jacket.r, -28)];
    const d = `M${text(a)}C${text(at(u, x, z + 26))} ${text(at(to, L.jacket.r + 26, Z - 6))} ${text(b)}`;
    return `<path class="gs-hose" d="${d}"/><path class="gs-hose-shine" d="${d}"/><circle class="gs-joint" cx="${f1(b[0])}" cy="${f1(b[1])}" r="4.2"/>`;
  })
  .join("");

/** The gas's tint: cool blue, through clear, to warm. */
export const tintOf = (celsius: number) =>
  `color-mix(in oklab, #ff8a4a ${Math.max(0, Math.min(100, celsius / 0.9)).toFixed(0)}%, #6fb4ff)`;

/** Everything that changes, drawn into the figure. */
function draw(svg: SVGSVGElement, p: SyringeFigureProps) {
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-draw="${name}"]`)!;
  const face = faceAt(p.volume);
  const [rod, thumb] = [face + PISTON, face + PISTON + ROD];
  const out = L.jacket.u1 + L.upright;
  // Outside, past the far upright: the rod and the plate a thumb pushes.
  q("outside").innerHTML =
    DEFS +
    `<path class="gs-dark" d="${body(thumb, thumb + THUMB, 15)}"/><path class="gs-dark-face" d="${disc(thumb, 15)}"/>` +
    `<path class="gs-steel" d="${body(out, thumb, 5)}"/>`;
  const { u0, r, wall } = L.barrel;
  const { u1 } = L.jacket;
  q("barrel").innerHTML =
    `<path class="gs-steel" d="${body(rod, u1, 5)}"/>` +
    `<path class="gs-gas" data-gas="" style="fill:${tintOf(p.celsius)}" d="${body(u0, face, r)}"/>` +
    `<path class="gs-rubber" d="${body(face, rod, r)}"/><path class="gs-rubber-face" d="${disc(face, r)}"/><path class="gs-rib" d="${[2.6, 6].map((d) => pathOf(arc(face + d, r, EDGE, EDGE + 180))).join("")}"/>` +
    `<path class="gs-glass" d="${body(u0, u1, r + wall)}"/>${SCALE}` +
    `<path class="gs-water" d="${body(u0, u1, L.jacket.r)}"/>`;
  // The needle, over the dial.
  const share = Math.max(0, Math.min(1.02, p.pressure / L.gauge.most));
  const a = ((225 - 270 * share) * Math.PI) / 180;
  const dial = (len: number, by = 0): Flat =>
    at(L.gauge.u + len * Math.cos(a + by), L.gauge.x + 0.4, Z + len * Math.sin(a + by));
  const hub = at(L.gauge.u, L.gauge.x + 0.6, Z);
  q("needle").innerHTML =
    `<path class="gs-needle" data-kpa="${p.pressure.toFixed(0)}" d="${pathOf([dial(22), dial(2, 1.6), dial(7, Math.PI), dial(2, -1.6)], true)}"/>` +
    `<circle class="gs-hub" cx="${f1(hub[0])}" cy="${f1(hub[1])}" r="3.4"/>`;
  const hoses = q("hoses");
  if (!hoses.firstChild) hoses.innerHTML = HOSES;
  svg.querySelector('[data-digits="heater"]')!.textContent = `${p.celsius.toFixed(0)} °C`;

  let over = "";
  if (p.layers.labels)
    for (const [group, letter] of Object.entries(p.letters)) {
      const anchor = (L.anchors as Record<string, readonly [number, number, number]>)[group];
      if (!anchor) continue;
      const [ax, ay] = at(...anchor);
      const ty = ay - 24;
      over += `<path class="iso-line" data-tone="mid" d="${pathOf([
        [ax, ay],
        [ax, ty + 6],
      ])}"/><rect class="gs-letter-box" x="${f1(ax - 6)}" y="${f1(ty - 6)}" width="12" height="12"/><text class="gs-letter" x="${f1(ax)}" y="${f1(ty + 3.5)}">${letter}</text>`;
    }
  svg.querySelector("[data-over]")!.innerHTML = over;
}

export function SyringeFigure(props: SyringeFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const { volume, pick, onVolume } = props;

  useLayoutEffect(() => {
    const host = stage.current;
    if (!host) return;
    // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline
    // once. It is generated by build.mjs from the kit (no user input reaches it).
    let svg = host.querySelector("svg");
    if (!svg) {
      host.innerHTML = SYRINGE_SVG;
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
    for (const el of svg.querySelectorAll<SVGGElement>(".gs-part"))
      el.toggleAttribute("data-picked", el.dataset.piece === pick);
  }, [pick]);

  const set = (ml: number) =>
    onVolume(Math.min(SYRINGE.most, Math.max(SYRINGE.least, Math.round(ml * 2) / 2)));
  const drag = useRef<{ id: number; x: number; y: number; from: number } | null>(null);
  return (
    <div
      ref={stage}
      className="iso-stage gs-stage"
      tabIndex={0}
      role="slider"
      aria-label={props.label}
      aria-valuemin={SYRINGE.least}
      aria-valuemax={SYRINGE.most}
      aria-valuenow={volume}
      aria-valuetext={props.valueText}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: volume };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        // Only the movement along the syringe counts, as it lies on the page.
        const scale = L.width / (stage.current?.getBoundingClientRect().width || 1);
        const by = ((e.clientX - d.x) * AXLE[0] + (e.clientY - d.y) * AXLE[1]) * scale;
        set(d.from + by / (AXLE[0] ** 2 + AXLE[1] ** 2) / L.barrel.perMl);
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        const by = e.shiftKey ? 5 : 0.5;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") set(volume + by);
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") set(volume - by);
        else if (e.key === "Home") set(SYRINGE.least);
        else if (e.key === "End") set(SYRINGE.most);
        else if (e.key === " " || e.key === "Enter") props.onTap();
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
