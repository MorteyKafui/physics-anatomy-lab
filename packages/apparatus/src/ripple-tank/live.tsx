"use client";

/**
 * The ripple tank, live (Simulations, ADR 0049): the Anatomy figure from figures/ripple-tank/build.mjs,
 * answering the model in @pa/physics. The static parts are the audited drawing (art.ts). Behind a hole in
 * it is the water, a picture painted afresh at every frame (water.ts); on it this layer draws what
 * changes: the bar or the dippers, what stands in the water, the cork, and what explains them (lines.ts).
 *
 * It is controlled: the screen owns the set-up, and this reports what the visitor does to the drawing
 * (moves the cork, pulls the dippers apart, turns the wall).
 */
import { waterWave, wallAt, type WaterPlace, type Tank } from "@pa/physics";
import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { RIPPLE_LAYOUT as L, RIPPLE_SVG } from "./art";
import { bracket, n1, onWater, raysOf, rulersOf, SIDES, type LineWords, type Ruler } from "./lines";
import { painter, pictureOf, wavesOf } from "./water";

/** Where the bar and the dippers touch the water, m from its middle along the tank. */
export const MAKERS = { bar: (L.hang.u + 0) / 1000, dippers: (L.hang.u + 5) / 1000 } as const;

/** Something the visitor moves by hand on the water. */
export interface RippleHandle {
  readonly id: "cork" | "main";
  readonly name: string;
  readonly words: string;
  readonly at: WaterPlace;
  /** For a screen reader: how far it is along its way, and between what. */
  readonly value: number;
  readonly limits: readonly [number, number];
  /** Which way its value goes on the drawing. */
  readonly upright: boolean;
}

export interface RippleFigureProps {
  readonly tank: Tank;
  readonly on: boolean;
  /** On the speed box: "10.0 Hz". */
  readonly speed: string;
  readonly cork: WaterPlace;
  /** Seconds of the water's time in a second. */
  readonly rate: number;
  readonly paused: boolean;
  readonly still: boolean;
  readonly layers: { readonly rays: boolean; readonly ruler: boolean; readonly labels: boolean };
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  readonly words: LineWords;
  readonly handles: readonly RippleHandle[];
  /** Moved by hand to a place in the tank, m; or by the keys, so many steps right and away. */
  readonly onMove: (id: RippleHandle["id"], to: WaterPlace) => void;
  readonly onNudge: (id: RippleHandle["id"], right: number, away: number, large: boolean) => void;
  readonly onMotor: () => void;
  /** Held at this moment of the wave, ωt, with the water put into the drawing itself: for pictures. */
  readonly moment?: number;
}

const P = L.P as unknown as Projection;
const at = (u: number, x: number, z: number): Flat => iso([x, -u, z], P);
const quad = (cls: string, points: Flat[], side = "") =>
  `<path class="${cls}"${side ? ` data-side="${side}"` : ""} d="${pathOf(points, true)}"/>`;
const box = (
  cls: string,
  [u0, u1]: readonly [number, number],
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
) =>
  quad(cls, [at(u0, x0, z1), at(u1, x0, z1), at(u1, x1, z1), at(u0, x1, z1)], "top") +
  quad(cls, [at(u0, x1, z0), at(u1, x1, z0), at(u1, x1, z1), at(u0, x1, z1)], "front");
const line = (cls: string, ...points: Flat[]) => `<path class="${cls}" d="${pathOf(points)}"/>`;
const WATER = L.water;
/** Pixels a height of 1 moves the bar, the dippers and the cork. */
const BOB = 3.2;
/** How long the water takes to come to rest, or to start, s. */
const SETTLES = 0.7;

/** The bar, or the bar lifted clear of the water with its dippers under it. */
function makerArt({ from }: Tank): string {
  const { u, x, z } = L.hang;
  const bar = from.kind === "bar";
  const [low, high] = bar ? [WATER.z - 1, WATER.z + 9] : [WATER.z + 16, WATER.z + 25];
  const threads = [-x, x].map((v) => line("rk-thread", at(u, v, z), at(u, v, high))).join("");
  let dippers = "";
  if (from.kind === "dippers")
    for (const [, y] of from.at) {
      const v = -y * 1000;
      const [bx, by] = at(u + 5, v, WATER.z + 3);
      dippers +=
        box("rk-steel", [u - 4, u + 7], [v - 3, v + 3], [low + 1, high + 2]) +
        line("rk-rod", at(u + 5, v, low + 2), at(u + 5, v, WATER.z + 4)) +
        `<circle class="rk-ball" cx="${n1(bx)}" cy="${n1(by)}" r="6"/><circle class="rk-shine" cx="${n1(bx - 1.8)}" cy="${n1(by - 2)}" r="1.7"/>`;
    }
  const beam = box("rk-bar", [u - 4, u + 4], [-112, 112], [low, high]);
  // The dippers hang on its right-hand side, in front of it.
  return threads + beam + dippers;
}

/** What stands in the water: a barrier, a wall, or the glass that makes it shallow. */
function thingArt({ thing }: Tank, clip: string): string {
  if (!thing) return "";
  // Only just out of the water, so that a narrow gap is not hidden behind its near side.
  const [low, high] = [WATER.z - 1, WATER.z + 3.5];
  if (thing.kind === "barrier") {
    const edges = [
      -SIDES.y,
      ...[...thing.gaps].sort((a, b) => a.from - b.from).flatMap((g) => [g.from, g.to]),
      SIDES.y,
    ];
    let out = "";
    // From the far side to the near one.
    for (let i = edges.length - 2; i >= 0; i -= 2) {
      const [near, far] = [edges[i]!, edges[i + 1]!];
      if (far - near > 1e-4)
        out += box(
          "rk-block",
          [thing.x * 1000 - 3, thing.x * 1000 + 3],
          [-far * 1000, -near * 1000],
          [low, high],
        );
    }
    return `<g data-thing="barrier">${out}</g>`;
  }
  if (thing.kind === "wall") {
    const steps = thing.bend === 0 ? 1 : 32;
    const rows = Array.from({ length: steps + 1 }, (_, i) => wallAt(thing, (2 * i) / steps - 1));
    const thick = 0.0022;
    const side = (s: number, z: number) =>
      rows.map(({ at: [x, y], faces: [a, b] }) => {
        const [u, v] = [(x + s * thick * a) * 1000, (y + s * thick * b) * 1000];
        return at(u, -v, z);
      });
    // Whichever side looks toward the viewer is seen; it is drawn under the top.
    const looks = Math.sin(thing.faces) < 0 ? 1 : -1;
    const faces = [1, -1].map((s) =>
      quad("rk-block", [...side(s * looks, low), ...side(s * looks, high).reverse()], "front"),
    );
    return `<g data-thing="wall">${faces.reverse().join("")}${quad("rk-block", [...side(1, high), ...side(-1, high).reverse()], "top")}</g>`;
  }
  const [cos, sin] = [Math.cos(thing.angle), Math.sin(thing.angle)];
  const [x0, y0] = thing.through;
  const place = (past: number, along: number): WaterPlace => [
    x0 + past * cos - along * sin,
    y0 + past * sin + along * cos,
  ];
  const edge = [onWater(place(0, -0.5)), onWater(place(0, 0.5))];
  return (
    `<g data-thing="shallow" clip-path="url(#${clip})">` +
    quad("rk-glass", [...edge, onWater(place(0.7, 0.5)), onWater(place(0.7, -0.5))]) +
    line("rk-edge", ...edge) +
    line("rk-edge-light", onWater(place(0.002, -0.5)), onWater(place(0.002, 0.5))) +
    `</g>`
  );
}

/** The cork, upright in the water, with a pin and a flag so that its bobbing is seen. */
const CORK = (() => {
  const [x, y] = at(0, 0, WATER.z);
  return (
    `<ellipse class="rk-cork-shade" cx="${n1(x)}" cy="${n1(y + 3)}" rx="10" ry="6.4"/>` +
    `<path class="rk-cork" data-side="front" d="M${n1(x - 7.5)} ${n1(y - 5)}v6a7.5 5.6 0 0 0 15 0v-6z"/>` +
    `<ellipse class="rk-cork" data-side="top" cx="${n1(x)}" cy="${n1(y - 5)}" rx="7.5" ry="5.6"/>` +
    `<path class="rk-pin" d="M${n1(x)} ${n1(y - 5)}v-21"/><path class="rk-flag" d="M${n1(x)} ${n1(y - 27)}l13 4.5l-13 4.5z"/>`
  );
})();

/** The motor's lead, along the rail and down to the speed box. */
const CABLE = (() => {
  const { motor, bridge, cable } = L;
  const [rx, rz] = cable.rail;
  const [bu, bx, bz] = cable.box;
  const p = ([x, y]: Flat) => `${n1(x)} ${n1(y)}`;
  const d =
    // From the back of the motor over the far rail, and along the worktop behind the tank.
    `M${p(at(bridge.u - 6, -14, motor.z + 2))}C${p(at(bridge.u - 22, -40, motor.z - 8))} ${p(at(-192, rx + 40, rz + 16))} ${p(at(-190, rx + 4, rz + 1))}` +
    `S${p(at(-184, rx - 22, 0))} ${p(at(-150, rx - 26, 0))}` +
    `S${p(at(30, rx - 26, 0))} ${p(at(bu, bx, bz))}`;
  return `<path class="rk-cable" d="${d}"/><path class="rk-cable-shine" d="${d}"/>`;
})();

/** Everything that changes with the set-up. */
function dress(host: HTMLElement, p: RippleFigureProps, clip: string) {
  const svg = host.querySelector("svg")!;
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-draw="${name}"]`)!;
  svg.querySelector('[data-digits="speed"]')!.textContent = p.speed;
  const [x0, y0] = at(0, 0, WATER.z);
  const [cx, cy] = onWater(p.cork);
  q("water").innerHTML =
    `<g class="rk-part" data-piece="thing">${thingArt(p.tank, clip)}</g>` +
    `<g class="rk-lines" clip-path="url(#${clip})">${p.layers.rays ? raysOf(p.tank, p.cork, p.words) : ""}</g>` +
    `<g class="rk-part" data-piece="cork" transform="translate(${n1(cx - x0)} ${n1(cy - y0)})"><g data-draw="cork">${CORK}</g></g>`;
  q("maker").innerHTML = makerArt(p.tank);
  let over = "";
  if (p.layers.labels) {
    const { thing } = p.tank;
    const standing: WaterPlace | null = !thing
      ? null
      : thing.kind === "barrier"
        ? [thing.x, 0.1]
        : thing.kind === "wall"
          ? wallAt(thing, 0).at
          : [0.14, -0.04];
    const places: Record<string, Flat | null> = {
      ...Object.fromEntries(
        Object.entries(L.anchors).map(([id, [u, x, z]]) => [id, at(u, x, z)] as const),
      ),
      maker: at(L.hang.u + 2, 98, WATER.z + 14),
      cork: [cx, cy - 26],
      thing: standing && onWater(standing, thing?.kind === "shallow" ? 0 : 4),
    };
    for (const [group, letter] of Object.entries(p.letters)) {
      const place = places[group];
      if (!place) continue;
      const [x, y] = place;
      const ty = Math.max(12, y - 24);
      over += `<path class="rk-leader" d="${pathOf([
        [x, y],
        [x, ty + 9],
      ])}"/><rect class="rk-letter-box" x="${n1(x - 9)}" y="${n1(ty - 9)}" width="18" height="18"/><text class="rk-letter" x="${n1(x)}" y="${n1(ty + 4.4)}">${letter}</text>`;
    }
  }
  svg.querySelector("[data-over]")!.innerHTML = over;
  for (const h of p.handles) {
    const el = host.querySelector<HTMLElement>(`[data-handle="${h.id}"]`);
    if (!el) continue;
    const [x, y] = onWater(h.at);
    el.style.left = `${((x / L.width) * 100).toFixed(2)}%`;
    el.style.top = `${(((y - (h.id === "cork" ? 8 : 0)) / L.height) * 100).toFixed(2)}%`;
  }
}

/** What moves, worked out for a set-up a moment after it changes. */
interface Water {
  readonly key: string;
  readonly picture: ReturnType<typeof pictureOf>;
  readonly cork: readonly [number, number];
  readonly corkKey: string;
  readonly rulers: readonly Ruler[];
}

export function RippleFigure(props: RippleFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  const clip = `rk-${useId().replace(/[^\w]/g, "")}`;
  const { pick, paused, still, moment } = props;
  const live = useRef({
    phase: 0.6,
    strength: props.on ? 1 : 0,
    water: undefined as Water | undefined,
    paint: undefined as ReturnType<typeof painter> | undefined,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
    draw: () => {},
  });

  // Set up once: the drawing arrives with this script, not in the page's HTML as well, so it is kept
  // offline once. It is generated by build.mjs from the kit (no user input reaches it).
  useLayoutEffect(() => {
    const [host, dots] = [art.current, canvas.current];
    if (!host || !dots || host.querySelector("svg")) return;
    host.innerHTML = RIPPLE_SVG;
    const svg = host.querySelector("svg")!;
    const [x, y, w, h] = L.seen;
    svg.insertAdjacentHTML(
      "afterbegin",
      `<clipPath id="${clip}"><rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}"/></clipPath><image data-picture="water" x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" preserveAspectRatio="none"/>`,
    );
    svg.insertAdjacentHTML(
      "beforeend",
      `${CABLE}<g class="rk-rulers" clip-path="url(#${clip})"></g><g data-over="" aria-hidden="true"></g>`,
    );
    live.current.paint = painter(dots);
    live.current.draw = () => {
      const { water, paint, phase, strength } = live.current;
      if (!water || !paint) return;
      paint(water.picture, phase, strength);
      const rise = Math.cos(phase) * strength * BOB;
      const by = (name: string, move: string) =>
        svg.querySelector(`[data-draw="${name}"]`)?.setAttribute("transform", move);
      by("maker", `translate(0 ${(-rise).toFixed(2)})`);
      const [re, im] = water.cork;
      const bob = (re * Math.cos(phase) + im * Math.sin(phase)) * strength * 2 * BOB;
      by("cork", `translate(0 ${(-Math.max(-9, Math.min(9, bob))).toFixed(2)})`);
      // A weight off the motor's middle is what shakes the bridge.
      const [mx, my] = at(L.bridge.u, L.motor.x, L.motor.z);
      const weight = svg.querySelector('[data-draw="weight"]')!;
      if (!weight.firstChild)
        weight.innerHTML = `<g transform="translate(${n1(mx)} ${n1(my)}) scale(1 .6)"><g data-turn=""><path class="rk-weight" d="M0 0L9 -5A10.3 10.3 0 0 1 9 5Z"/></g><circle class="rk-axle" r="2.6"/></g>`;
      weight
        .querySelector("[data-turn]")!
        .setAttribute("transform", `rotate(${(((phase * 180) / Math.PI) % 360).toFixed(1)})`);
      const paths = svg.querySelectorAll(".rk-rulers path");
      water.rulers.forEach((r, i) => paths[i]?.setAttribute("d", bracket(r, phase)));
    };
  }, [clip]);

  // The waves of a new set-up take longer than a frame on a slow phone, so the control that asked for
  // them, and all that is quick, is drawn first. Only the newest set-up is ever worked out.
  const work = useRef(() => {});
  useLayoutEffect(() => {
    work.current = () => {
      const p = latest.current;
      const now = live.current;
      const key = JSON.stringify(p.tank);
      const corkKey = `${key}${p.cork.join()}`;
      const was = now.water;
      if (was?.corkKey === corkKey && was.rulers.length > 0 === p.layers.ruler) return;
      const out = new Float64Array(2);
      wavesOf(p.tank).at(p.cork[0], p.cork[1], out);
      const rulers = p.layers.ruler ? rulersOf(p.tank) : [];
      now.water = {
        key,
        corkKey,
        picture: was?.key === key ? was.picture : pictureOf(p.tank),
        cork: [out[0]!, out[1]!],
        rulers,
      };
      const holder = art.current?.querySelector(".rk-rulers");
      if (holder)
        holder.innerHTML = rulers
          .map((r) => {
            const [x, y] = onWater(r.middle);
            return `<path class="rk-span"/><text class="rk-value" data-ruler="" x="${n1(x)}" y="${n1(y + (p.cork[1] < 0 ? -8 : 24))}">${p.words.measured(r.count, (r.far * 100).toFixed(1))}</text>`;
          })
          .join("");
      now.draw();
    };
  }, []);

  useLayoutEffect(() => {
    latest.current = props;
    if (!stage.current || !art.current?.querySelector("svg")) return;
    dress(stage.current, props, clip);
    const now = live.current;
    if (moment !== undefined) {
      now.phase = moment;
      now.strength = 1;
      work.current();
      now.draw();
      art.current
        .querySelector('[data-picture="water"]')!
        .setAttribute("href", canvas.current!.toDataURL("image/webp", 0.9));
      return;
    }
    // The cork was drawn afresh, so it is put back to where the wave has it.
    now.draw();
    clearTimeout(now.timer);
    const wait = requestAnimationFrame(() => {
      now.timer = setTimeout(() => work.current(), 0);
    });
    // An earlier wait that has not begun is let go of, unless nothing has been drawn yet.
    return () => {
      if (now.water) cancelAnimationFrame(wait);
    };
  });

  // Moving: the wave goes on from where it was, whatever is changed meanwhile.
  useEffect(() => {
    if (moment !== undefined) return;
    const now = live.current;
    if (still || paused) {
      now.strength = latest.current.on ? 1 : 0;
      now.draw();
      return;
    }
    let last = 0;
    let frame = requestAnimationFrame(function tick(time) {
      const { on, rate, tank } = latest.current;
      const gone = last ? Math.min(0.1, (time - last) / 1000) : 0;
      last = time;
      const goal = on ? 1 : 0;
      const moves = now.strength > 0 || on;
      now.strength +=
        Math.sign(goal - now.strength) * Math.min(gone / SETTLES, Math.abs(goal - now.strength));
      now.phase = (now.phase + 2 * Math.PI * tank.frequency * rate * gone) % (2000 * Math.PI);
      // Still water is drawn once.
      if (moves) now.draw();
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [paused, still, moment, props.on]);

  // Choosing a legend entry picks its part out.
  useEffect(() => {
    const svg = art.current?.querySelector("svg");
    if (!svg) return;
    svg.toggleAttribute("data-pick", pick !== null);
    for (const el of svg.querySelectorAll<SVGGElement>(".rk-part"))
      el.toggleAttribute("data-picked", el.dataset.piece === pick);
  });

  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);
  /** The place in the tank under a point of the page. */
  const under = (clientX: number, clientY: number): WaterPlace => {
    const r = stage.current!.getBoundingClientRect();
    const [x, y] = [
      ((clientX - r.left) / r.width) * L.width,
      ((clientY - r.top) / r.height) * L.height,
    ];
    const [ox, oy] = onWater([0, 0]);
    const [ax] = onWater([1, 0]);
    const [, by] = onWater([0, 1]);
    return [(x - ox) / (ax - ox), (y - oy) / (by - oy)];
  };
  const [sx, sy, sw, sh] = L.seen;
  const share = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
  return (
    <div
      ref={stage}
      className="iso-stage rk-stage"
      role="group"
      aria-label={props.label}
      // Sized from the start, so nothing moves when the drawing is put in.
      style={
        { aspectRatio: `${L.width} / ${L.height}`, "--iso-ar": L.width / L.height } as CSSProperties
      }
    >
      <canvas
        ref={canvas}
        aria-hidden
        data-picture-of="water"
        style={{
          left: share(sx, L.width),
          top: share(sy, L.height),
          width: share(sw, L.width),
          height: share(sh, L.height),
        }}
      />
      <div ref={art} className="rk-art" />
      {props.handles.map((h) => (
        <div
          key={h.id}
          data-handle={h.id}
          className="rk-handle"
          tabIndex={0}
          role="slider"
          aria-orientation={h.upright ? "vertical" : "horizontal"}
          aria-label={h.name}
          aria-valuemin={h.limits[0]}
          aria-valuemax={h.limits[1]}
          aria-valuenow={h.value}
          aria-valuetext={h.words}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            const [x, y] = under(e.clientX, e.clientY);
            // It keeps to the finger where it was taken hold of.
            drag.current = { id: e.pointerId, dx: h.at[0] - x, dy: h.at[1] - y };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            const [x, y] = under(e.clientX, e.clientY);
            props.onMove(h.id, [x + d.dx, y + d.dy]);
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={(e) => {
            const go = (right: number, away: number) =>
              props.onNudge(h.id, right, away, e.shiftKey);
            if (e.key === "ArrowRight") go(1, 0);
            else if (e.key === "ArrowLeft") go(-1, 0);
            else if (e.key === "ArrowUp") go(0, 1);
            else if (e.key === "ArrowDown") go(0, -1);
            else if (e.key === " " || e.key === "Enter") props.onMotor();
            else return;
            e.preventDefault();
          }}
        >
          {h.id === "main" && <span aria-hidden />}
        </div>
      ))}
    </div>
  );
}

/** The waves' length on the tank's own water, m: for a hint or a label that needs it. */
export const lengthIn = (tank: Tank) => waterWave(tank.frequency, tank.depth).length;
