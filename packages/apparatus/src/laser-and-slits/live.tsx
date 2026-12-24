"use client";

/**
 * The laser and slits, live (Simulations, ADR 0049): the Anatomy figure from
 * figures/laser-and-slits/build.mjs, answering the model in @pa/physics. The static parts are the
 * audited drawing (art.ts); this layer moves the screen along the bench and the light meter's probe
 * across it, and draws the light, the slits in the slide, the probe's lead and the meter's number.
 *
 * It is controlled: the screen owns the set-up, and this reports what the visitor does to the
 * drawing (drags the screen along the bench, presses the keys).
 */
import { brightFringe, highestOrder, SPEED_OF_LIGHT } from "@pa/physics";
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { LASER_LAYOUT as L, LASER_SVG } from "./art";
import { WIDE_LAYOUT, WIDE_SVG } from "./art-wide";
import { brightness, lightInk, strip, type Light } from "./light";

export interface LaserFigureProps {
  readonly light: Light;
  /** Where the light meter's probe is, m from the middle of the screen. */
  readonly probe: number;
  readonly layers: {
    /** The beam in the air, which a real one shows only in dust or smoke. */
    readonly beam: boolean;
    /** The way from each of two slits to the light meter. */
    readonly paths?: boolean;
    readonly labels: boolean;
  };
  /** The legend group picked out, or null. */
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  readonly valueText: string;
  readonly onDistance: (metres: number) => void;
  /** Space or Enter on the apparatus: switch the laser. */
  readonly onSwitch: () => void;
}

/** What the bench allows, m. */
export const LASER_SETUP = { near: L.near, far: L.far } as const;

/** Light is drawn this many times slower than it is: red then waves about once in two seconds. */
export const SLOWED = 1e15;
/** Waves a second, as drawn. */
export const drawnFrequency = (wavelength: number) => SPEED_OF_LIGHT / wavelength / SLOWED;

const P = L.P as unknown as Projection;
/** A place on the bench: along it to the right, toward the viewer, and up. */
const at = (u: number, x: number, z: number): Flat => iso([x, -u, z], P);
const f1 = (v: number) => v.toFixed(1);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Half the height of the beam: a laser's, opened out to 6 mm. */
const TALL = 1.5;
/** Units across the bench for a metre on the screen. */
const across = (metres: number) => metres * L.perMetre;
/** The screen that is up: a grating has a wide one. */
const screenOf = (l: Light) =>
  l.grating ? WIDE_LAYOUT : { card: L.card, carriage: L.carriage, anchor: L.anchors.screen };

/** A smooth line through points (Catmull-Rom, as cubic curves). */
function smooth(points: Flat[]) {
  let d = `M${f1(points[0]![0])} ${f1(points[0]![1])}`;
  for (let i = 0; i + 1 < points.length; i++) {
    const [a, b, c, e] = [
      points[Math.max(0, i - 1)]!,
      points[i]!,
      points[i + 1]!,
      points[Math.min(points.length - 1, i + 2)]!,
    ];
    const p = (q: Flat, r: Flat, s: Flat, by: number): Flat => [
      q[0] + ((s[0] - r[0]) / 6) * by,
      q[1] + ((s[1] - r[1]) / 6) * by,
    ];
    const [u, v] = [p(b, a, c, 1), p(c, b, e, -1)];
    d += `C${f1(u[0])} ${f1(u[1])} ${f1(v[0])} ${f1(v[1])} ${f1(c[0])} ${f1(c[1])}`;
  }
  return d;
}

/** The narrow screen's own drawing, kept while the wide one is up. */
let narrow = "";

/** Everything that changes, drawn into the figure. */
function draw(svg: SVGSVGElement, p: LaserFigureProps) {
  const { light: l } = p;
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-${name}]`);
  const { card, carriage, anchor: screenAnchor } = screenOf(l);
  const half = card.wide / L.perMetre;
  // The two screens change places when the slide does.
  const stand = q("screen")!;
  const up = l.grating ? "wide" : "narrow";
  if (stand.dataset.up !== up) {
    if (narrow === "") narrow = stand.innerHTML;
    stand.innerHTML = l.grating ? WIDE_SVG : narrow;
    stand.dataset.up = up;
  }
  const shift = (l.distance - L.near) * L.perMetre;
  const face = L.face + shift;
  const x = L.cx + across(p.probe);
  const o = at(0, 0, 0);
  const moved = (u: number, dx: number) => {
    const m = at(u, dx, 0);
    return `translate(${(m[0] - o[0]).toFixed(2)} ${(m[1] - o[1]).toFixed(2)})`;
  };
  svg.toggleAttribute("data-on", l.on);
  svg.style.setProperty("--ls-light", lightInk(l));
  stand.setAttribute("transform", moved(shift, 0));
  q("probe")?.setAttribute("transform", moved(0, across(p.probe)));

  // The light on the card, a picture laid in the card's own plane.
  const picture = strip(l, half, l.grating ? 1200 : 420);
  const [a, b, c] = [
    at(L.face, L.cx - card.wide, L.axis + TALL),
    at(L.face, L.cx + card.wide, L.axis + TALL),
    at(L.face, L.cx - card.wide, L.axis - TALL),
  ];
  const plane = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1], a[0], a[1]];
  q("light")!.innerHTML = picture
    ? `<image href="${picture}" width="1" height="1" preserveAspectRatio="none" transform="matrix(${plane.map((v) => v.toFixed(3)).join(" ")})"/>`
    : "";

  // The slits, drawn wide: they are a twenty-fifth of a millimetre across. A grating's lines are
  // finer still, so a patch of them stands for them all.
  const [many, apart] = l.grating ? [17, 0.8] : [l.count, 2.6];
  const slitAt = (i: number) => L.cx + (i - (many - 1) / 2) * apart;
  let slits = "";
  for (let i = 0; i < many; i++)
    slits += pathOf([at(L.slits, slitAt(i), L.axis - 5), at(L.slits, slitAt(i), L.axis + 5)]);
  // Drawn as they are chosen: 0.02 to 0.08 mm, by how thick the line is.
  const thick = l.grating ? 0.35 : 0.4 + (l.width * 1e3 - 0.02) * 20;
  q("slits")!.innerHTML =
    `<path class="ls-slit" style="stroke-width:${thick.toFixed(2)}" d="${slits}"/>`;

  // The beam: level from the laser to the slits, spreading beyond them.
  const far = svg.querySelector<SVGGElement>('[data-beam="far"]')!;
  const close = svg.querySelector<SVGGElement>('[data-beam="near"]')!;
  if (l.on && p.layers.beam) {
    const quad = (pts: Flat[]) => pathOf(pts, true);
    close.innerHTML = `<path class="ls-beam" d="${quad([
      at(L.nose, L.cx, L.axis - TALL),
      at(L.nose, L.cx, L.axis + TALL),
      at(L.slits, L.cx, L.axis + TALL),
      at(L.slits, L.cx, L.axis - TALL),
    ])}"/>`;
    if (l.grating) {
      // A thin beam to each spot that reaches the screen.
      const most = highestOrder(l.wavelength, l.spacing);
      let beams = "";
      for (let order = -most; order <= most; order++) {
        const y = brightFringe(order, l.wavelength, l.distance, l.spacing)!;
        const share = brightness(l, y);
        if (Math.abs(y) > half || share < 0.01) continue;
        const sx = L.cx + across(y);
        beams += `<path class="ls-ray" style="opacity:${(0.75 * Math.sqrt(share)).toFixed(2)}" d="${quad(
          [
            at(L.slits + 3.2, L.cx, L.axis - TALL),
            at(L.slits + 3.2, L.cx, L.axis + TALL),
            at(face, sx, L.axis + TALL),
            at(face, sx, L.axis - TALL),
          ],
        )}"/>`;
      }
      far.innerHTML = beams;
    } else {
      // As far across as the light of one slit reaches before its first dark place.
      const reach = Math.min(half, (l.wavelength * l.distance) / l.width);
      far.innerHTML = [1, 0.62, 0.3]
        .map((s) => {
          const w = across(reach) * s;
          return `<path class="ls-fan" d="${quad([
            at(L.slits + 3.2, L.cx, L.axis - TALL),
            at(L.slits + 3.2, L.cx, L.axis + TALL),
            at(face, L.cx - w, L.axis + TALL),
            at(face, L.cx + w, L.axis + TALL),
            at(face, L.cx + w, L.axis - TALL),
            at(face, L.cx - w, L.axis - TALL),
          ])}"/>`;
        })
        .join("");
    }
  } else far.innerHTML = close.innerHTML = "";
  if (p.layers.paths) {
    const first = Math.floor((many - 1) / 2);
    const ends = many > 1 ? [first, first + 1] : [0];
    far.innerHTML += `<path class="ls-way" d="${ends
      .map((i) => pathOf([at(L.slits + 3.2, slitAt(i), L.axis), at(face, x, L.axis)]))
      .join("")}"/>`;
  }

  // The probe's lead: over the back of the screen, down to the worktop and along to the meter.
  const top = carriage[2];
  const [bu, bx, bz] = L.box;
  const lead = smooth([
    at(face + 1, x, top),
    at(face + 9, x + 3, top + 5),
    at(face + 17, x + 14, top - 22),
    at(face + 20, 26, 20),
    at(face + 26, 30, 1),
    at((face + 26 + bu) / 2, 38, 1),
    at(bu - 9, bx + 9, 1.5),
    at(bu - 1, bx + 10, bz),
  ]);
  q("lead")!.innerHTML =
    `<path class="ls-lead" d="${lead}"/><path class="ls-lead-shine" d="${lead}"/>`;

  const digits = svg.querySelector("[data-digits]");
  if (digits) digits.textContent = `${(brightness(l, p.probe) * 100).toFixed(0)}%`;

  let over = "";
  if (p.layers.labels)
    for (const [group, letter] of Object.entries(p.letters)) {
      const anchor =
        group === "screen"
          ? screenAnchor
          : (L.anchors as Record<string, readonly [number, number, number]>)[group];
      if (!anchor) continue;
      const [ax, ay] = at(anchor[0] + (group === "screen" ? shift : 0), anchor[1], anchor[2]);
      const ty = ay - 22;
      over += `<path class="iso-line" data-tone="mid" d="M${f1(ax)} ${f1(ay)}L${f1(ax)} ${f1(ty + 6)}"/><rect class="ls-letter-box" x="${f1(ax - 6)}" y="${f1(ty - 6)}" width="12" height="12"/><text class="ls-letter" x="${f1(ax)}" y="${f1(ty + 3.5)}">${letter}</text>`;
    }
  q("over")!.innerHTML = over;
}

export function LaserFigure(props: LaserFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const [lo, hi] = [L.near, L.far];
  const { light, pick, onDistance } = props;

  useLayoutEffect(() => {
    const host = stage.current;
    if (!host) return;
    // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline
    // once. It is generated by build.mjs from the kit (no user input reaches it).
    let svg = host.querySelector("svg");
    if (!svg) {
      host.innerHTML = LASER_SVG;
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
    for (const el of svg.querySelectorAll<SVGGElement>(".ls-part")) {
      const piece = el.dataset.piece === "box" ? "meter" : el.dataset.piece;
      el.toggleAttribute("data-picked", piece === pick);
    }
  }, [pick]);

  const set = (metres: number) => onDistance(Math.round(clamp(metres, lo, hi) * 100) / 100);
  const drag = useRef<{ id: number; x: number; y: number; from: number } | null>(null);
  return (
    <div
      ref={stage}
      className="iso-stage ls-stage"
      tabIndex={0}
      role="slider"
      aria-label={props.label}
      aria-valuemin={lo * 100}
      aria-valuemax={hi * 100}
      aria-valuenow={Math.round(light.distance * 100)}
      aria-valuetext={props.valueText}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: light.distance };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        // Only the movement along the bench counts, as it lies on the screen.
        const scale = L.width / (stage.current?.getBoundingClientRect().width || 1);
        const [a, b] = [at(0, 0, 0), at(L.perMetre, 0, 0)];
        const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
        const by = ((e.clientX - d.x) * ux + (e.clientY - d.y) * uy) * scale;
        set(d.from + by / (ux * ux + uy * uy));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        const by = e.shiftKey ? 0.1 : 0.01;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") set(light.distance + by);
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") set(light.distance - by);
        else if (e.key === "Home") set(lo);
        else if (e.key === "End") set(hi);
        else if (e.key === " " || e.key === "Enter") props.onSwitch();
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
