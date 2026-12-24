"use client";

/**
 * A planet and its star, live (Simulations, ADRs 0049 and 0065): there is no bench that holds a planet,
 * so the real bodies are drawn, on the plane they move in, seen from above it at the kit's own tilt.
 * Distances are to scale; the bodies are not, or they would be too small to see, and the drawing says
 * so. Round the Earth, the Earth is to scale too, and only the satellite is drawn bigger. Where each is
 * comes from @pa/physics.
 *
 * It keeps no clock: the screen's run clock tells it each moment (`hear`), so the graph shows the same
 * one. It reports what the visitor does: drag to change the speed it starts with, press to let it go.
 */
import { straightOn, type Orbit } from "@pa/physics";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
} from "react";

import type { Flat } from "../sonometer/project";
import { equatorPath, facing, landPath, RISE, SATELLITE } from "./earth";

export interface OrbitFigureProps {
  /** The path, with distances and times in the units below. */
  readonly orbit: Orbit;
  /** The orbit's metres in one unit of distance, and its seconds in one unit of the clock. */
  readonly metres: number;
  readonly seconds: number;
  /** The star's mass, in Suns: a heavier one is bigger and bluer. */
  readonly star: number;
  /** A star whose mass is being worked out: drawn grey, the same size whatever it is. */
  readonly veiled?: boolean;
  /**
   * The Earth in the middle instead, and a satellite going round: its radius in units of distance, and
   * how many units of the clock it takes to turn once.
   */
  readonly earth?: { readonly radius: number; readonly day: number } | undefined;
  /** When gravity was turned off, in the clock's units: from there it goes straight on. */
  readonly cut?: number | undefined;
  /** How far from the star the drawing reaches, in units of distance. */
  readonly reach: number;
  /** When the planet leaves the drawing, or Infinity. */
  readonly leaves: number;
  /** The clock's units since it was let go, or null while it is held. */
  readonly time: () => number | null;
  /** A moment to draw instead, for a picture. */
  readonly moment?: number;
  readonly hear: (draw: () => void) => () => void;
  readonly layers: {
    readonly path: boolean;
    readonly areas: boolean;
    readonly arrows: boolean;
    readonly labels: boolean;
    /** The nearest and furthest points, the axes and the empty focus. */
    readonly marks?: boolean;
  };
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly words: {
    readonly unit: string;
    readonly scale: string;
    /** A distance in full, where a number and the unit would not say it. */
    readonly far?: (v: number) => string;
    readonly nearest?: string;
    readonly furthest?: string;
    readonly focus?: string;
  };
  readonly label: string;
  readonly valueText: string;
  /** The speed it starts with, km/s, its range, and its smallest and largest step. */
  readonly speed: number;
  readonly speeds: readonly [number, number];
  readonly steps?: readonly [number, number];
  readonly onSpeed: (kms: number) => void;
  readonly onRelease: () => void;
}

const W = 760;
const H = 470;
const CENTRE: Flat = [430, 238];
/** The plane of the orbit, tilted as the kit tilts a bench: 36° above it. */
const TILT = Math.sin(RISE);
/** Half the width the drawing's reach is given. */
const HALF = 350;
/** Sectors in one turn, each a twelfth of the time. */
const SHARES = 12;
/** Places worked out along each. */
const EACH = 20;
const f1 = (v: number) => v.toFixed(1);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Faint stars, the same ones every time. */
const SKY = (() => {
  let seed = 11;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 130 }, () => {
    const [x, y, r] = [next() * W, next() * H, 0.4 + next() * 0.9];
    return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r.toFixed(2)}" opacity="${(0.2 + next() * 0.6).toFixed(2)}"/>`;
  }).join("");
})();

/** A star's kind, by its mass: orange, yellow-white or blue-white; grey where that is not told. */
const kindOf = (star: number, veiled?: boolean) =>
  veiled ? "grey" : star < 0.8 ? "orange" : star < 1.4 ? "yellow" : "white";

/** How big a star is drawn, by its mass. */
const bigOf = (star: number, veiled?: boolean) => 15 + 7 * (veiled ? 1 : star);

/** The nearest and furthest points of a path, its axes, and the focus with nothing in it. */
function marksOf(p: OrbitFigureProps, at: (x: number, y: number) => Flat): string {
  const { orbit, metres, words } = p;
  const start = orbit.at(0).x / metres;
  const [near, far] = [orbit.nearest / metres, orbit.furthest / metres];
  const said = words.far ?? ((v: number) => `${v.toFixed(2)} ${words.unit}`);
  // It starts at one end of its longest axis, which is the x axis.
  const [right, left] = Math.abs(start - near) <= Math.abs(start - far) ? [near, far] : [far, near];
  const tick = ([x, y]: Flat) => `M${f1(x)} ${f1(y - 7)}v14`;
  const name = ([x, y]: Flat, text: string, side: number) =>
    `<text class="or-mark-name" x="${f1(x + side * 8)}" y="${f1(y + 22)}" text-anchor="${side > 0 ? "end" : "start"}">${text}</text>`;
  const nameOf = (v: number) =>
    `${v === near && near !== far ? words.nearest : v === far && near !== far ? words.furthest : words.nearest} ${said(v)}`;
  const r = at(right, 0);
  if (!Number.isFinite(far))
    return `<path class="or-axis" d="M${f1(CENTRE[0])} ${f1(CENTRE[1])}L${f1(r[0])} ${f1(r[1])}${tick(r)}"/>${name(r, nameOf(near), 1)}`;
  const l = at(-left, 0);
  const middle = (right - left) / 2;
  const [a, e] = [(near + far) / 2, orbit.eccentricity];
  const b = a * Math.sqrt(1 - e * e);
  // The letter a goes on the half without the empty focus's name, clear of the body in the middle.
  const long = middle > 0 ? l : r;
  const along = e > 0.25 && e < 0.7 ? 0.88 : 0.5;
  const [c, top, foot, empty] = [at(middle, 0), at(middle, b), at(middle, -b), at(2 * middle, 0)];
  return (
    `<path class="or-axis" d="M${f1(l[0])} ${f1(l[1])}L${f1(r[0])} ${f1(r[1])}M${f1(top[0])} ${f1(top[1])}L${f1(foot[0])} ${f1(foot[1])}${tick(l)}${tick(r)}"/>` +
    `<text class="or-mark-name" x="${f1(c[0] + (long[0] - c[0]) * along)}" y="${f1(c[1] - 6)}" text-anchor="middle">a</text>` +
    `<text class="or-mark-name" x="${f1(c[0] + 7)}" y="${f1((c[1] + top[1]) / 2)}">b</text>` +
    (e < 0.02
      ? ""
      : `<circle class="or-focus" cx="${f1(empty[0])}" cy="${f1(empty[1])}" r="4.5"/>` +
        `<text class="or-mark-name" x="${f1(empty[0])}" y="${f1(empty[1] - 11)}" text-anchor="middle">${words.focus}</text>`) +
    name(l, nameOf(left), -1) +
    name(r, nameOf(right), 1)
  );
}

/** What a set-up was drawn with, kept until it changes. */
interface Known {
  readonly orbit: Orbit;
  readonly once: number;
  readonly reach: number;
  readonly star: number;
  readonly path: boolean;
  readonly marks: boolean;
  readonly veiled: boolean;
  /** The places it passes in once round, in units of distance, and where they are drawn. */
  readonly passes: readonly (readonly [number, number])[];
  readonly places: readonly string[];
}

function gradients(id: string) {
  const star = (kind: string) =>
    `<radialGradient id="${id}-${kind}" cx="0.4" cy="0.36" r="0.72"><stop offset="0" class="or-${kind}-0"/><stop offset="0.55" class="or-${kind}-1"/><stop offset="1" class="or-${kind}-2"/></radialGradient>` +
    `<radialGradient id="${id}-${kind}-glow"><stop offset="0" class="or-${kind}-1" stop-opacity="0.55"/><stop offset="0.35" class="or-${kind}-1" stop-opacity="0.2"/><stop offset="1" class="or-${kind}-1" stop-opacity="0"/></radialGradient>`;
  return (
    ["orange", "yellow", "white", "grey"].map(star).join("") +
    `<linearGradient id="${id}-night"><stop offset="0.36" class="or-night" stop-opacity="0"/><stop offset="0.62" class="or-night" stop-opacity="0.82"/></linearGradient>` +
    `<clipPath id="${id}-ball"><circle r="11"/></clipPath>` +
    `<radialGradient id="${id}-globe" cx="0.36" cy="0.3" r="0.8"><stop offset="0" class="or-globe-0"/><stop offset="0.6" class="or-globe-1"/><stop offset="1" class="or-globe-2"/></radialGradient>` +
    `<radialGradient id="${id}-shade" cx="0.36" cy="0.3" r="0.8"><stop offset="0.45" class="or-night" stop-opacity="0"/><stop offset="1" class="or-night" stop-opacity="0.72"/></radialGradient>` +
    `<radialGradient id="${id}-air"><stop offset="0.86" class="or-air" stop-opacity="0.5"/><stop offset="1" class="or-air" stop-opacity="0"/></radialGradient>`
  );
}

/** Land and cloud on a ball of radius 11: enough to read as a world. */
const LAND =
  "M-8 -5C-5 -9 0 -8 1 -5S-2 -1 -4 1S-7 1 -8 -1zM2 -9C5 -8 8 -5 8 -3S5 -4 4 -6zM0 2C3 0 6 1 6 4S3 9 1 9S-2 5 0 2zM-8 5C-6 4 -4 6 -5 8S-8 7 -8 5z";
const CLOUD = "M-10 -1Q-4 -4 2 -2T10 -1M-7 6Q-1 3 7 5M-5 -8Q0 -6 6 -8";

const never = () => () => {};

/** How far apart the rings are, for how far the drawing reaches. */
const RINGS = [
  [1.6, 0.5],
  [4, 1],
  [10, 2],
  [25, 5],
  [50, 10],
  [100, 20],
] as const;
const roundStep = (reach: number) => RINGS.find(([to]) => reach <= to)?.[1] ?? 50;

export function OrbitFigure(props: OrbitFigureProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  // Drawn by the browser alone, as the benches are: the page's HTML would hold an empty sky, and the
  // offline pack would carry the drawing twice.
  const here = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const svg = useRef<SVGSVGElement>(null);
  const known = useRef<Known>(undefined);
  const latest = useRef(props);
  latest.current = props;
  const { hear, pick, speed, speeds } = props;

  const draw = () => {
    const el = svg.current;
    if (!el) return;
    const p = latest.current;
    const q = (name: string) => el.querySelector<SVGGElement>(`[data-${name}]`)!;
    const held = p.moment === undefined && p.time() === null;
    const t = p.moment ?? p.time() ?? 0;
    const place = (time: number) => {
      const from = p.cut !== undefined && time > p.cut ? p.cut : time;
      const on = p.orbit.at(from * p.seconds);
      const m = from === time ? on : straightOn(on, (time - from) * p.seconds);
      return { x: m.x / p.metres, y: m.y / p.metres, vx: m.vx, vy: m.vy };
    };
    const now = place(t);
    const away = Math.hypot(now.x, now.y);
    // Going straight, it is kept in the drawing by stepping back from it.
    const straight = p.cut !== undefined && t > p.cut;
    const reach = straight ? Math.max(p.reach, away * 1.12) : p.reach;
    const scale = HALF / reach;
    /** A place in units of distance, on the drawing. */
    const at = (x: number, y: number): Flat => [
      CENTRE[0] + x * scale,
      CENTRE[1] - y * scale * TILT,
    ];
    const turn = p.orbit.period ? p.orbit.period / p.seconds : undefined;
    const once = Math.min(turn ?? Infinity, p.leaves);
    const marks = Boolean(p.layers.marks);
    const veiled = Boolean(p.veiled);
    const { earth } = p;
    const ball = earth ? earth.radius * scale : bigOf(p.star, p.veiled);

    // What only a new set-up changes is drawn once for it: the rings, the star, the whole path, and
    // the places the planet passes. A frame then only adds to them, so a slow phone keeps up.
    const was = known.current;
    const other = was?.orbit !== p.orbit || was.once !== once;
    const fresh =
      other ||
      was.reach !== reach ||
      was.star !== p.star ||
      was.path !== p.layers.path ||
      was.marks !== marks ||
      was.veiled !== veiled;
    if (fresh) {
      let rings = "";
      const step = roundStep(reach);
      for (let r = step; r <= reach + 1e-9; r += step) {
        const [rx, ry] = [r * scale, r * scale * TILT];
        rings += `<ellipse cx="${CENTRE[0]}" cy="${CENTRE[1]}" rx="${f1(rx)}" ry="${f1(ry)}"/>`;
        // Under the globe there is no room for a number.
        if (!earth || ry > ball + 4)
          rings += `<text x="${CENTRE[0]}" y="${f1(CENTRE[1] + ry + 13)}">${r} ${p.words.unit}</text>`;
      }
      q("rings").innerHTML = rings;
      const kind = kindOf(p.star, p.veiled);
      q("star").innerHTML = earth
        ? `<g transform="translate(${CENTRE[0]} ${CENTRE[1]})"><circle r="${f1(ball * 1.08)}" fill="url(#${id}-air)"/>` +
          `<circle r="${f1(ball)}" fill="url(#${id}-globe)"/><path class="or-land" data-land=""/>` +
          `<path class="or-equator" d="${equatorPath(ball)}"/><circle r="${f1(ball)}" fill="url(#${id}-shade)"/></g>`
        : `<circle cx="${CENTRE[0]}" cy="${CENTRE[1]}" r="${f1(ball * 3.4)}" fill="url(#${id}-${kind}-glow)"/>` +
          `<circle cx="${CENTRE[0]}" cy="${CENTRE[1]}" r="${f1(ball)}" fill="url(#${id}-${kind})"/>`;
      const passes = other
        ? Array.from({ length: SHARES * EACH + 1 }, (_, i) => {
            const m = p.orbit.at(((once * i) / (SHARES * EACH)) * p.seconds);
            return [m.x / p.metres, m.y / p.metres] as const;
          })
        : was.passes;
      const places = passes.map(([x, y]) => {
        const [sx, sy] = at(x, y);
        return `${f1(sx)} ${f1(sy)}`;
      });
      const trail =
        (p.layers.path ? `<path class="or-whole" d="M${places.join("L")}"/>` : "") +
        `<path class="or-path"/>`;
      q("trail").innerHTML = trail;
      // The near half of the plane passes in front of the globe: all of it that is outside the globe.
      q("near-trail").innerHTML = earth ? trail : "";
      q("near")
        .querySelector("path")!
        .setAttribute(
          "d",
          `M0 ${CENTRE[1]}H${W}V${H}H0ZM${f1(CENTRE[0] - ball)} ${CENTRE[1]}A${f1(ball)} ${f1(ball * TILT)} 0 0 0 ${f1(CENTRE[0] + ball)} ${CENTRE[1]}Z`,
        );
      // Over the globe, which would hide the middle of them.
      const marked = marks ? marksOf(p, at) : "";
      q("marks").innerHTML = earth ? "" : marked;
      q("near-marks").innerHTML = earth ? marked : "";
      known.current = {
        orbit: p.orbit,
        once,
        reach,
        star: p.star,
        path: p.layers.path,
        marks,
        veiled,
        passes,
        places,
      };
    }
    const { places } = known.current!;
    const [px, py] = at(now.x, now.y);
    const here = `${f1(px)} ${f1(py)}`;
    /** How many of the places it has passed since it was let go, at most the once round. */
    const passed = Math.min(1, Math.min(t, p.cut ?? Infinity) / once) * SHARES * EACH;
    const whole = passed >= SHARES * EACH;
    /** Where it left the path, once gravity is off. */
    const left = straight ? place(p.cut!) : undefined;
    const corner = left ? at(left.x, left.y).map(f1).join(" ") : here;

    const trail =
      t > 0
        ? `M${places.slice(0, Math.floor(passed) + 1).join("L")}${whole ? "" : `L${corner}`}` +
          (left ? `M${corner}L${here}` : "")
        : "";
    for (const path of el.querySelectorAll(".or-path")) path.setAttribute("d", trail);

    // Equal areas: the line from star to planet, shaded for each twelfth of the time.
    let areas = "";
    if (p.layers.areas && !held)
      for (let i = 0; i * EACH < passed - 1e-6; i++) {
        const end = (i + 1) * EACH;
        const edge = places.slice(i * EACH, Math.min(end, Math.floor(passed)) + 1).join("L");
        areas += `<path data-share="${i % 2}" d="M${CENTRE[0]} ${CENTRE[1]}L${edge}${end <= passed ? "" : `L${corner}`}Z"/>`;
      }
    q("areas").innerHTML = areas;
    q("near-areas").innerHTML = earth ? areas : "";

    if (earth) {
      // Straight up from the place that was under the satellite when it was let go.
      const spin = (2 * Math.PI * t) / earth.day;
      q("land").setAttribute("d", landPath(ball, spin));
      const [ux, uy] = [Math.cos(spin), Math.sin(spin)];
      const spot = facing(ux, uy, 0);
      const foot = at(ux * earth.radius, uy * earth.radius);
      const tip = at(ux * away, uy * away);
      const seen = spot.near > 0;
      const up = `<path class="or-up" d="M${f1(foot[0])} ${f1(foot[1])}L${f1(tip[0])} ${f1(tip[1])}"/>${seen ? `<circle class="or-place" cx="${f1(foot[0])}" cy="${f1(foot[1])}" r="3.4"/>` : ""}`;
      q("up").innerHTML = seen ? "" : up;
      q("near-up").innerHTML = seen ? up : "";
    } else q("up").innerHTML = q("near-up").innerHTML = "";

    // The planet, its day side towards the star.
    const planet = q("planet");
    planet.setAttribute(
      "transform",
      `translate(${px.toFixed(2)} ${py.toFixed(2)})${earth ? " scale(1.25)" : ""}`,
    );
    if (!earth) {
      const lit = (Math.atan2(CENTRE[1] - py, CENTRE[0] - px) * 180) / Math.PI;
      planet
        .querySelector("[data-night]")!
        .setAttribute("transform", `rotate(${(lit + 180).toFixed(1)})`);
    }
    // Behind the star it is drawn behind it.
    const front = py >= CENTRE[1];
    if ((planet.dataset.front === "1") !== front) {
      planet.dataset.front = front ? "1" : "0";
      if (front) q("near-up").after(planet);
      else q("star").before(planet);
    }
    planet.style.visibility = t > p.leaves ? "hidden" : "";

    let arrows = "";
    const behind = earth && !front && Math.hypot(px - CENTRE[0], py - CENTRE[1]) < ball;
    if (p.layers.arrows && t <= p.leaves && !behind) {
      const arrow = (dx: number, dy: number, name: string) => {
        const long = Math.hypot(dx, dy);
        if (long < 4) return "";
        const [ux, uy] = [dx / long, dy / long];
        const [x, y] = [px + dx, py + dy];
        const h = Math.min(9, long);
        return `<g class="or-arrow" data-arrow="${name}"><path d="M${f1(px)} ${f1(py)}L${f1(x - ux * h)} ${f1(y - uy * h)}"/><path class="or-head" d="M${f1(x)} ${f1(y)}L${f1(x - ux * h - uy * h * 0.45)} ${f1(y - uy * h + ux * h * 0.45)}L${f1(x - ux * h + uy * h * 0.45)} ${f1(y - uy * h - ux * h * 0.45)}z"/></g>`;
      };
      // 1.6 units of drawing for each km/s; the pull is shown by its share of what it is at 1 AU
      // from the Sun, as a root, so that both ends of a long path can be seen. Round the Earth, where
      // speeds are smaller, 9 for each km/s, and the pull by its share of what it is 13 000 km out.
      const fast = earth ? 9 : 1.6;
      const pull = straight ? 0 : earth ? (42 * 13) / away : 42 * Math.sqrt(p.star / away ** 2);
      const along: Flat = [(-now.x / away) * pull, (now.y / away) * pull * TILT];
      arrows =
        arrow((now.vx / 1000) * fast, (-now.vy / 1000) * fast * TILT, "speed") +
        arrow(
          ...(Math.hypot(...along) > 130 ? ([along[0] / 2, along[1] / 2] as Flat) : along),
          "pull",
        );
    }
    q("arrows").innerHTML = arrows;

    let letters = "";
    if (p.layers.labels)
      for (const [group, letter] of Object.entries(p.letters)) {
        const [ax, ay] =
          group === "star"
            ? [CENTRE[0], CENTRE[1] - ball]
            : group === "planet"
              ? [px, py - 11]
              : [CENTRE[0] - HALF * 0.7, CENTRE[1] - HALF * 0.7 * TILT];
        letters += `<path class="iso-line" data-tone="mid" d="M${f1(ax)} ${f1(ay)}v-14"/><rect class="or-letter-box" x="${f1(ax - 7)}" y="${f1(ay - 28)}" width="14" height="14"/><text class="or-letter" x="${f1(ax)}" y="${f1(ay - 17.4)}">${letter}</text>`;
      }
    q("over").innerHTML = letters;
  };

  useLayoutEffect(draw);
  // `draw` reads everything from `latest`, so the first one does for good.
  useEffect(() => hear(draw), [hear]);

  const [lo, hi] = speeds;
  const [fine, coarse] = props.steps ?? [0.1, 5];
  const set = (kms: number) =>
    props.onSpeed(Math.round(clamp(kms, lo, hi) / fine) / Math.round(1 / fine));
  const drag = useRef<{ id: number; y: number; from: number } | null>(null);
  const on = (group: string) => (pick === group ? "" : undefined);
  return (
    <div
      className="iso-stage or-stage"
      tabIndex={0}
      role="slider"
      aria-orientation="vertical"
      aria-label={props.label}
      aria-valuemin={lo}
      aria-valuemax={hi}
      aria-valuenow={speed}
      aria-valuetext={props.valueText}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        drag.current = { id: e.pointerId, y: e.clientY, from: speed };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        // The planet starts moving up the drawing, so up is faster: two small steps a pixel.
        const next = d.from + (d.y - e.clientY) * 2 * fine;
        if (Math.abs(next - speed) >= fine) set(next);
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        const by = e.shiftKey ? coarse : fine;
        if (e.key === "ArrowUp" || e.key === "ArrowRight") set(speed + by);
        else if (e.key === "ArrowDown" || e.key === "ArrowLeft") set(speed - by);
        else if (e.key === "Home") set(lo);
        else if (e.key === "End") set(hi);
        else if (e.key === " " || e.key === "Enter") props.onRelease();
        else return;
        e.preventDefault();
      }}
      style={{ aspectRatio: `${W} / ${H}`, "--iso-ar": W / H } as CSSProperties}
    >
      {here && (
        <svg
          ref={svg}
          className="iso-svg or-svg"
          viewBox={`0 0 ${W} ${H}`}
          aria-hidden
          data-pick={pick === null ? undefined : ""}
        >
          <defs dangerouslySetInnerHTML={{ __html: gradients(id) }} />
          <g className="or-sky" dangerouslySetInnerHTML={{ __html: SKY }} />
          <clipPath id={`${id}-near`} data-near="">
            <path clipRule="evenodd" />
          </clipPath>
          <g className="or-rings" data-rings="" />
          <g className="or-areas or-part" data-picked={on("path")} data-areas="" />
          <g className="or-part" data-picked={on("path")} data-trail="" />
          <g className="or-marks" data-marks="" />
          <g data-up="" />
          <g>
            <g className="or-part" data-picked={on("star")} data-star="" />
            <g clipPath={`url(#${id}-near)`} data-over-globe="">
              <g className="or-areas or-part" data-picked={on("path")} data-near-areas="" />
              <g className="or-part" data-picked={on("path")} data-near-trail="" />
            </g>
            <g data-near-up="" />
            {props.earth ? (
              <g
                key="satellite"
                className="or-part"
                data-picked={on("planet")}
                data-planet=""
                dangerouslySetInnerHTML={{ __html: SATELLITE }}
              />
            ) : (
              <g key="planet" className="or-part" data-picked={on("planet")} data-planet="">
                <circle className="or-sea" r="11" />
                <g clipPath={`url(#${id}-ball)`}>
                  <path className="or-land" d={LAND} />
                  <path className="or-cloud" d={CLOUD} />
                  <rect
                    data-night=""
                    x="-12"
                    y="-12"
                    width="24"
                    height="24"
                    fill={`url(#${id}-night)`}
                  />
                </g>
                <circle className="or-rim" r="11" />
              </g>
            )}
          </g>
          <g className="or-marks" data-near-marks="" />
          <g data-arrows="" />
          <text className="or-scale" x={14} y={H - 12}>
            {props.words.scale}
          </text>
          <g data-over="" />
        </svg>
      )}
    </div>
  );
}
