"use client";

/**
 * A planet and its star, live (Simulations, ADRs 0049 and 0065): there is no bench that holds a planet,
 * so the real bodies are drawn, on the plane they move in, seen from above it at the kit's own tilt.
 * Distances are to scale; the bodies are not, or they would be too small to see, and the drawing says
 * so. Where the planet is comes from @pa/physics.
 *
 * It keeps no clock: the screen's run clock tells it each moment (`hear`), so the graph shows the same
 * one. It reports what the visitor does: drag to change the speed it starts with, press to let it go.
 */
import type { Orbit } from "@pa/physics";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
} from "react";

import type { Flat } from "../sonometer/project";

export interface OrbitFigureProps {
  /** The path, with distances and times in the units below. */
  readonly orbit: Orbit;
  /** The orbit's metres in one unit of distance, and its seconds in one unit of the clock. */
  readonly metres: number;
  readonly seconds: number;
  /** The star's mass, in Suns: a heavier one is bigger and bluer. */
  readonly star: number;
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
  };
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly words: { readonly unit: string; readonly scale: string };
  readonly label: string;
  readonly valueText: string;
  /** The speed it starts with, km/s, and its range. */
  readonly speed: number;
  readonly speeds: readonly [number, number];
  readonly onSpeed: (kms: number) => void;
  readonly onRelease: () => void;
}

const W = 760;
const H = 470;
const CENTRE: Flat = [430, 238];
/** The plane of the orbit, tilted as the kit tilts a bench: 36° above it. */
const TILT = Math.sin((36 * Math.PI) / 180);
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

/** A star's kind, by its mass: orange, yellow-white or blue-white. */
const kindOf = (star: number) => (star < 0.8 ? "orange" : star < 1.4 ? "yellow" : "white");

/** How big a star is drawn, by its mass. */
const bigOf = (star: number) => 15 + 7 * star;

/** What a set-up was drawn with, kept until it changes. */
interface Known {
  readonly orbit: Orbit;
  readonly reach: number;
  readonly star: number;
  readonly path: boolean;
  readonly places: readonly string[];
}

function gradients(id: string) {
  const star = (kind: string) =>
    `<radialGradient id="${id}-${kind}" cx="0.4" cy="0.36" r="0.72"><stop offset="0" class="or-${kind}-0"/><stop offset="0.55" class="or-${kind}-1"/><stop offset="1" class="or-${kind}-2"/></radialGradient>` +
    `<radialGradient id="${id}-${kind}-glow"><stop offset="0" class="or-${kind}-1" stop-opacity="0.55"/><stop offset="0.35" class="or-${kind}-1" stop-opacity="0.2"/><stop offset="1" class="or-${kind}-1" stop-opacity="0"/></radialGradient>`;
  return (
    ["orange", "yellow", "white"].map(star).join("") +
    `<linearGradient id="${id}-night"><stop offset="0.36" class="or-night" stop-opacity="0"/><stop offset="0.62" class="or-night" stop-opacity="0.82"/></linearGradient>` +
    `<clipPath id="${id}-ball"><circle r="11"/></clipPath>`
  );
}

/** Land and cloud on a ball of radius 11: enough to read as a world. */
const LAND =
  "M-8 -5C-5 -9 0 -8 1 -5S-2 -1 -4 1S-7 1 -8 -1zM2 -9C5 -8 8 -5 8 -3S5 -4 4 -6zM0 2C3 0 6 1 6 4S3 9 1 9S-2 5 0 2zM-8 5C-6 4 -4 6 -5 8S-8 7 -8 5z";
const CLOUD = "M-10 -1Q-4 -4 2 -2T10 -1M-7 6Q-1 3 7 5M-5 -8Q0 -6 6 -8";

const never = () => () => {};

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
    const scale = HALF / p.reach;
    /** A place in units of distance, on the drawing. */
    const at = (x: number, y: number): Flat => [
      CENTRE[0] + x * scale,
      CENTRE[1] - y * scale * TILT,
    ];
    const place = (t: number) => {
      const m = p.orbit.at(t * p.seconds);
      return { x: m.x / p.metres, y: m.y / p.metres, vx: m.vx, vy: m.vy };
    };
    const spot = (t: number) => {
      const m = place(t);
      return at(m.x, m.y);
    };
    const held = p.moment === undefined && p.time() === null;
    const t = p.moment ?? p.time() ?? 0;
    const turn = p.orbit.period ? p.orbit.period / p.seconds : undefined;
    const once = Math.min(turn ?? Infinity, p.leaves);

    // What only a new set-up changes is drawn once for it: the rings, the star, the whole path, and
    // the places the planet passes. A frame then only adds to them, so a slow phone keeps up.
    const was = known.current;
    const fresh =
      was?.orbit !== p.orbit ||
      was.reach !== p.reach ||
      was.star !== p.star ||
      was.path !== p.layers.path;
    if (fresh) {
      let rings = "";
      const step = p.reach > 4 ? 2 : p.reach > 1.6 ? 1 : 0.5;
      for (let r = step; r <= p.reach + 1e-9; r += step) {
        const [rx, ry] = [r * scale, r * scale * TILT];
        rings += `<ellipse cx="${CENTRE[0]}" cy="${CENTRE[1]}" rx="${f1(rx)}" ry="${f1(ry)}"/>`;
        rings += `<text x="${CENTRE[0]}" y="${f1(CENTRE[1] + ry + 13)}">${r} ${p.words.unit}</text>`;
      }
      q("rings").innerHTML = rings;
      const kind = kindOf(p.star);
      q("star").innerHTML =
        `<circle cx="${CENTRE[0]}" cy="${CENTRE[1]}" r="${f1(bigOf(p.star) * 3.4)}" fill="url(#${id}-${kind}-glow)"/>` +
        `<circle cx="${CENTRE[0]}" cy="${CENTRE[1]}" r="${f1(bigOf(p.star))}" fill="url(#${id}-${kind})"/>`;
      const places = Array.from({ length: SHARES * EACH + 1 }, (_, i) => {
        const [x, y] = spot((once * i) / (SHARES * EACH));
        return `${f1(x)} ${f1(y)}`;
      });
      q("trail").innerHTML =
        (p.layers.path ? `<path class="or-whole" d="M${places.join("L")}"/>` : "") +
        `<path class="or-path"/>`;
      known.current = {
        orbit: p.orbit,
        reach: p.reach,
        star: p.star,
        path: p.layers.path,
        places,
      };
    }
    const { places } = known.current!;
    const now = place(t);
    const [px, py] = at(now.x, now.y);
    const here = `${f1(px)} ${f1(py)}`;
    /** How many of the places it has passed since it was let go, at most the once round. */
    const passed = Math.min(1, t / once) * SHARES * EACH;
    const whole = passed >= SHARES * EACH;

    q("trail")
      .querySelector(".or-path")!
      .setAttribute(
        "d",
        t > 0
          ? `M${places.slice(0, Math.floor(passed) + 1).join("L")}${whole ? "" : `L${here}`}`
          : "",
      );

    // Equal areas: the line from star to planet, shaded for each twelfth of the time.
    let areas = "";
    if (p.layers.areas && !held)
      for (let i = 0; i * EACH < passed - 1e-6; i++) {
        const end = (i + 1) * EACH;
        const edge = places.slice(i * EACH, Math.min(end, Math.floor(passed)) + 1).join("L");
        areas += `<path data-share="${i % 2}" d="M${CENTRE[0]} ${CENTRE[1]}L${edge}${end <= passed ? "" : `L${here}`}Z"/>`;
      }
    q("areas").innerHTML = areas;

    // The planet, its day side towards the star.
    const big = bigOf(p.star);
    const lit = (Math.atan2(CENTRE[1] - py, CENTRE[0] - px) * 180) / Math.PI;
    const planet = q("planet");
    planet.setAttribute("transform", `translate(${px.toFixed(2)} ${py.toFixed(2)})`);
    planet
      .querySelector("[data-night]")!
      .setAttribute("transform", `rotate(${(lit + 180).toFixed(1)})`);
    // Behind the star it is drawn behind it.
    const front = py >= CENTRE[1];
    if ((planet.dataset.front === "1") !== front) {
      planet.dataset.front = front ? "1" : "0";
      if (front) q("star").after(planet);
      else q("star").before(planet);
    }
    planet.style.visibility = t > p.leaves ? "hidden" : "";

    let arrows = "";
    if (p.layers.arrows && t <= p.leaves) {
      const arrow = (dx: number, dy: number, name: string) => {
        const long = Math.hypot(dx, dy);
        if (long < 4) return "";
        const [ux, uy] = [dx / long, dy / long];
        const [x, y] = [px + dx, py + dy];
        const h = Math.min(9, long);
        return `<g class="or-arrow" data-arrow="${name}"><path d="M${f1(px)} ${f1(py)}L${f1(x - ux * h)} ${f1(y - uy * h)}"/><path class="or-head" d="M${f1(x)} ${f1(y)}L${f1(x - ux * h - uy * h * 0.45)} ${f1(y - uy * h + ux * h * 0.45)}L${f1(x - ux * h + uy * h * 0.45)} ${f1(y - uy * h - ux * h * 0.45)}z"/></g>`;
      };
      // 1.6 units of drawing for each km/s; the pull is shown by its share of what it is at 1 AU
      // from the Sun, as a root, so that both ends of a long path can be seen.
      const r = Math.hypot(now.x, now.y);
      const pull = 42 * Math.sqrt(p.star / (r * r));
      const along: Flat = [(-now.x / r) * pull, (now.y / r) * pull * TILT];
      arrows =
        arrow((now.vx / 1000) * 1.6, (-now.vy / 1000) * 1.6 * TILT, "speed") +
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
            ? [CENTRE[0], CENTRE[1] - big]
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
  const set = (kms: number) => props.onSpeed(Math.round(clamp(kms, lo, hi) * 10) / 10);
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
        // The planet starts moving up the drawing, so up is faster: 5 pixels for 1 km/s.
        const next = d.from + (d.y - e.clientY) / 5;
        if (Math.abs(next - speed) >= 0.1) set(next);
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        const by = e.shiftKey ? 5 : 0.1;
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
          <g className="or-rings" data-rings="" />
          <g className="or-areas or-part" data-picked={on("path")} data-areas="" />
          <g className="or-part" data-picked={on("path")} data-trail="" />
          <g>
            <g className="or-part" data-picked={on("star")} data-star="" />
            <g className="or-part" data-picked={on("planet")} data-planet="">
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
          </g>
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
