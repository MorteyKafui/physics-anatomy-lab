"use client";

/**
 * A trolley on a ramp, live (Simulations, ADRs 0049 and 0068): the Anatomy figure from
 * figures/trolley-on-a-ramp/build.mjs, answering the model in @pa/physics. The static parts are the
 * audited drawing (art.ts); this layer draws what tilts or moves: the ramp and its clamp, the motion
 * sensor, the trolley with its load, and the dots it leaves every tenth of a second.
 *
 * With a `pull` it is the other bench (build.mjs --pull): the same track, level, with a thread from the
 * trolley over a pulley to slotted masses, which fall and land in a tray of sand.
 *
 * It is controlled: the screen owns the set-up and the clock, and this reports what the visitor does
 * to the drawing (drags the trolley to where it starts, lets it go).
 */
import type { TrolleyRun } from "@pa/physics";
import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { TROLLEY_LAYOUT, TROLLEY_SVG } from "./art";
import { PULL_LAYOUT, PULL_SVG } from "./art-pull";

/** The bench, m: the ramp, how near the sensor and how far down the trolley's back can be, and a mark. */
export const TROLLEY_SETUP = { long: 2, top: 0.15, bottom: 1.8, body: 0.15, every: 0.1 } as const;
/** With the thread: where the trolley's back is as the hanging mass lands, m, and what one disc is, g. */
export const PULL_SETUP = { landing: 0.95, disc: 50, discs: 6 } as const;

/** What touches the ramp: its wheels alone, or a pad of something under it as well. */
export type TrolleySurface = "wheels" | "felt" | "wood" | "rubber";

export interface TrolleyFigureProps {
  readonly run: TrolleyRun;
  /** The ramp's slope, radians. */
  readonly slope: number;
  /** Where the trolley's back starts, m from the sensor. */
  readonly start: number;
  /** How many 250 g slabs it carries, and the pad that is down, if any. */
  readonly slabs: number;
  readonly surface: TrolleySurface;
  /**
   * Pulled along a level track by a hanging mass: how many of the 50 g discs hang, the hanger being
   * the first (the rest ride on the trolley), and whether a parcel rides there too.
   */
  readonly pull?: { readonly hanging: number; readonly parcel: boolean } | undefined;
  /** Seconds since it was let go, or null while it is held. */
  readonly time: () => number | null;
  /** Calls back at every frame, and gives back how to stop. */
  readonly hear: (draw: () => void) => () => void;
  readonly layers: {
    readonly marks: boolean;
    readonly arrows: boolean;
    readonly labels: boolean;
  };
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  readonly valueText: string;
  readonly onStart: (metres: number) => void;
  readonly onRelease: () => void;
}

/** The two benches: their drawings, where things are on them, and how they are seen. */
const RAMP = { svg: TROLLEY_SVG, L: TROLLEY_LAYOUT, P: TROLLEY_LAYOUT.P as unknown as Projection };
const LEVEL = { svg: PULL_SVG, L: PULL_LAYOUT, P: PULL_LAYOUT.P as unknown as Projection };
type Bench = typeof RAMP | typeof LEVEL;
const benchOf = (p: Pick<TrolleyFigureProps, "pull">): Bench => (p.pull ? LEVEL : RAMP);
const PER_METRE = TROLLEY_LAYOUT.perMetre;
const f1 = (v: number) => v.toFixed(1);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The ramp's half width and thickness, and the wheels' radius, in units of 5 mm. */
const [WIDE, THICK, WHEEL] = [11, 5, 4.2];

/** Places on the ramp: s metres down it from the sensor, x across it, n square to it above its top. */
function placer(slope: number, { L, P }: Bench) {
  const [c, z] = [Math.cos(slope), Math.sin(slope)];
  const { u, z: foot } = L.foot;
  return (s: number, x: number, n: number): Flat => {
    const up = (TROLLEY_SETUP.long - s) * PER_METRE;
    return iso([x, -(u - up * c + n * z), foot + up * z + n * c], P);
  };
}
type Place = ReturnType<typeof placer>;

/** The three sides of a box on the ramp that are seen: its front, its upper end and its top. */
function boxOn(
  at: Place,
  [s0, s1]: readonly [number, number],
  [x0, x1]: readonly [number, number],
  [n0, n1]: readonly [number, number],
  cls: string,
) {
  const quad = (pts: Flat[]) => pathOf(pts, true);
  return (
    `<path class="${cls}" data-side="end" d="${quad([at(s0, x0, n0), at(s0, x1, n0), at(s0, x1, n1), at(s0, x0, n1)])}"/>` +
    `<path class="${cls}" data-side="front" d="${quad([at(s0, x1, n0), at(s1, x1, n0), at(s1, x1, n1), at(s0, x1, n1)])}"/>` +
    `<path class="${cls}" data-side="top" d="${quad([at(s0, x0, n1), at(s1, x0, n1), at(s1, x1, n1), at(s0, x1, n1)])}"/>`
  );
}
const roundOn = (at: Place, s: number, x: number, n: number, r: number) =>
  pathOf(
    Array.from({ length: 24 }, (_, i) => {
      const a = (i * Math.PI) / 12;
      return at(s + (r * Math.cos(a)) / PER_METRE, x, n + r * Math.sin(a));
    }),
    true,
  );

/** The clamp that holds the ramp up. */
function clampAt(slope: number): string {
  const { L, P } = RAMP;
  // Where the ramp passes the stand, and the clamp's arm under it.
  const { u: su, x: sx, r } = L.stand;
  const high = L.foot.z + (L.foot.u - su) * Math.tan(slope) - THICK / Math.cos(slope) - 2.4;
  const free = (u: number, x: number, z: number) => iso([x, -u, z], P);
  const bar = (
    u0: number,
    u1: number,
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    cls: string,
  ) => {
    const q = (pts: Flat[]) => pathOf(pts, true);
    return (
      `<path class="${cls}" data-side="end" d="${q([free(u0, x0, z0), free(u0, x1, z0), free(u0, x1, z1), free(u0, x0, z1)])}"/>` +
      `<path class="${cls}" data-side="front" d="${q([free(u0, x1, z0), free(u1, x1, z0), free(u1, x1, z1), free(u0, x1, z1)])}"/>` +
      `<path class="${cls}" data-side="top" d="${q([free(u0, x0, z1), free(u1, x0, z1), free(u1, x1, z1), free(u0, x1, z1)])}"/>`
    );
  };
  return (
    bar(su - 4.5, su + 4.5, sx - 4.5, sx + 4.5, high - 5, high + 3.4, "tr-iron") +
    bar(su - r, su + r, sx + 4.5, WIDE - 1, high - 1.6, high + 1.6, "tr-steel")
  );
}

/** The track with its scale, its clamp where it is a ramp, and the stop at its end. */
function rampAt(at: Place, slope: number, bench: Bench): string {
  const { long } = TROLLEY_SETUP;
  const clampOn = "stand" in bench.L ? clampAt(slope) : "";
  let [fine, bold, words] = ["", "", ""];
  for (let cm = 0; cm <= long * 100; cm += 5) {
    const s = cm / 100;
    const d = pathOf([
      at(s, WIDE, 0),
      at(s, WIDE, cm % 50 === 0 ? -3 : cm % 10 === 0 ? -2.3 : -1.3),
    ]);
    if (cm % 50 === 0) bold += d;
    else fine += d;
    if (cm % 50 === 0 && cm > 0 && cm < long * 100) {
      const [x, y] = at(s, WIDE, -THICK - 5);
      words += `<text class="tr-number" x="${f1(x)}" y="${f1(y + 3)}">${cm}</text>`;
    }
  }
  const lines = [-0.45, 0.45]
    .map((k) => pathOf([at(0, WIDE * k, 0), at(long, WIDE * k, 0)]))
    .join("");
  return (
    clampOn +
    boxOn(at, [0, long], [-WIDE, WIDE], [-THICK, 0], "tr-ramp") +
    `<path class="tr-groove" d="${lines}"/><path class="tr-scale" d="${fine}"/><path class="tr-scale" data-bold d="${bold}"/>${words}` +
    boxOn(at, [1.955, 1.985], [-WIDE + 1, WIDE - 1], [0, 9], "tr-iron")
  );
}

/** How high above the track the thread runs, and the turns of the pulley: units. */
const THREAD = PULL_LAYOUT.pulley.z + PULL_LAYOUT.pulley.r - PULL_LAYOUT.foot.z;
/** Pixels to a unit, across the page. */
const UNIT = (iso([0, -10, 0], LEVEL.P)[0] - iso([0, 0, 0], LEVEL.P)[0]) / 10;
/** How much an upright round thing's top is seen from above, as a share of its width. */
const FLAT = Math.sin((20 * Math.PI) / 180);
/** A brass disc standing on a place on the page, up to another above it, r units across the middle. */
function discAt([x, y0]: Flat, [, y1]: Flat, r: number): string {
  const [rx, ry] = [r * UNIT, r * UNIT * FLAT];
  return (
    `<path class="tr-brass" data-side="front" d="M${f1(x - rx)} ${f1(y1)}V${f1(y0)}A${f1(rx)} ${f1(ry)} 0 0 0 ${f1(x + rx)} ${f1(y0)}V${f1(y1)}Z"/>` +
    `<ellipse class="tr-brass" data-side="top" cx="${f1(x)}" cy="${f1(y1)}" rx="${f1(rx)}" ry="${f1(ry)}"/>`
  );
}
/** Places on the page by (u, x, z) on the level bench. */
const free = (u: number, x: number, z: number) => iso([x, -u, z], LEVEL.P);
/** The hanger with its foot on the sand: a stem with a loop, and its discs. */
function hangerArt(hanging: number): string {
  const { pulley, sand } = PULL_LAYOUT;
  const u = pulley.u + pulley.r;
  let art = `<path class="tr-stem" d="${pathOf([free(u, 0, sand), free(u, 0, sand + STEM)])}"/>`;
  for (let i = 0; i < hanging; i++)
    art += discAt(free(u, 0, sand + i * 2.4), free(u, 0, sand + i * 2.4 + 2.1), 6);
  // The stem again, above the top disc.
  return `${art}<path class="tr-stem" d="${pathOf([free(u, 0, sand + hanging * 2.4), free(u, 0, sand + STEM)])}"/>`;
}
const STEM = 20;

/** The thread from the trolley over the pulley to the hanger, and slack once the hanger has landed. */
function threadAt(at: Place, x: number, up: number, slack: number): string {
  const { pulley } = PULL_LAYOUT;
  const over = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * (Math.PI / 2);
    return free(pulley.u + pulley.r * Math.sin(a), 0.4, pulley.z + pulley.r * Math.cos(a));
  });
  const from = at(x + TROLLEY_SETUP.body + 0.012, 0, THREAD);
  const [[hx, hy], foot] = [
    over.at(-1)!,
    free(pulley.u + pulley.r, 0.4, PULL_LAYOUT.sand + STEM + up),
  ];
  if (slack < 0.5) return pathOf([from, ...over, foot]);
  // It hangs in a loose curve as long as it was, plus what the trolley has let out.
  const bow = Math.min(26, Math.sqrt(0.75 * slack * (foot[1] - hy))) * UNIT * 0.8;
  const third = (foot[1] - hy) / 3;
  return `${pathOf([from, ...over])}C${f1(hx + bow)} ${f1(hy + third)} ${f1(hx - bow * 0.7)} ${f1(hy + 2 * third)} ${f1(foot[0])} ${f1(foot[1])}`;
}

/** The trolley with its back at the sensor: moved from there by where it is. */
function trolleyAt(
  at: Place,
  slabs: number,
  surface: TrolleySurface,
  pull: TrolleyFigureProps["pull"],
): string {
  const { body } = TROLLEY_SETUP;
  const wheel = (s: number, x: number) =>
    `<path class="tr-tyre" d="${roundOn(at, s, x, WHEEL, WHEEL)}"/>`;
  let load = "";
  for (let i = 0; i < slabs; i++)
    load += boxOn(at, [0.035, 0.115], [-6.5, 6.5], [12.4 + i * 3.4, 15.4 + i * 3.4], "tr-brass");
  if (pull) {
    // The parcel, and on top the discs that are not on the hanger.
    let top = 12.4 + slabs * 3.4;
    if (pull.parcel) {
      load +=
        boxOn(at, [0.03, 0.12], [-6.5, 6.5], [top, top + 13], "tr-parcel") +
        `<path class="tr-string" d="${pathOf([at(0.075, -6.5, top + 13), at(0.075, 6.5, top + 13), at(0.075, 6.5, top)])}"/>`;
      top += 13;
    }
    for (let i = PULL_SETUP.discs - pull.hanging; i > 0; i--, top += 1.8)
      load += discAt(at(0.075, 0, top), at(0.075, 0, top + 1.5), 5);
    // The hook the thread is tied to.
    load += `<path class="tr-hook" d="${pathOf([at(body, 0, THREAD), at(body + 0.012, 0, THREAD)])}"/>`;
  }
  return (
    [0.035, 0.115].map((s) => wheel(s, -9.4)).join("") +
    (surface === "wheels" ? "" : boxOn(at, [0.06, 0.09], [-7, 9.2], [0, 5], `tr-${surface}`)) +
    boxOn(at, [0, body], [-8.6, 8.6], [5, 12.4], "tr-body") +
    load +
    [0.035, 0.115]
      .map(
        (s) =>
          `${wheel(s, 9.6)}<path class="tr-hubcap" d="${roundOn(at, s, 9.7, WHEEL, WHEEL * 0.62)}"/>`,
      )
      .join("") +
    `<path class="tr-spokes" data-spokes=""/>`
  );
}

/** The motion sensor, standing on the ramp's upper end and looking down it. */
const sensorAt = (at: Place) => boxOn(at, [0.02, 0.07], [-7, 7], [0, 21], "tr-sensor");

function arrow(from: Flat, to: Flat, cls: string) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  if (long < 4) return "";
  const [ux, uy] = [dx / long, dy / long];
  const neck: Flat = [to[0] - ux * 7, to[1] - uy * 7];
  return `<g class="${cls}"><path d="${pathOf([from, neck])}"/><path class="tr-head" d="${pathOf([to, [neck[0] - uy * 3.6, neck[1] + ux * 3.6], [neck[0] + uy * 3.6, neck[1] - ux * 3.6]], true)}"/></g>`;
}

/** What a set-up was drawn with: only the trolley's place is worked out at a frame. */
interface Known {
  readonly slope: number;
  readonly slabs: number;
  readonly surface: TrolleySurface;
  readonly bench: Bench;
  readonly hanging: number | undefined;
  readonly parcel: boolean | undefined;
  readonly at: Place;
}

function draw(svg: SVGSVGElement, p: TrolleyFigureProps, was: Known | undefined): Known {
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-draw="${name}"]`)!;
  let known = was;
  const bench = benchOf(p);
  const { L, P } = bench;
  const { hanging, parcel } = p.pull ?? {};
  if (
    !known ||
    known.slope !== p.slope ||
    known.slabs !== p.slabs ||
    known.surface !== p.surface ||
    known.hanging !== hanging ||
    known.parcel !== parcel
  ) {
    const at = placer(p.slope, bench);
    if (known?.slope !== p.slope) {
      q("ramp").innerHTML = rampAt(at, p.slope, bench);
      q("sensor").innerHTML = sensorAt(at);
      // Its shadow on the worktop, wider and fainter the higher it is.
      const c = Math.cos(p.slope);
      const end = L.foot.u - TROLLEY_SETUP.long * PER_METRE * c;
      q("shadow").innerHTML = `<path class="tr-shadow" d="${pathOf(
        [
          [end, -WIDE],
          [L.foot.u - 8, -WIDE],
          [L.foot.u - 8, WIDE],
          [end, WIDE],
        ].map(([u, x]) => iso([x! - 6, -u!, 0], P)),
        true,
      )}"/>`;
    }
    q("trolley").innerHTML = trolleyAt(at, p.slabs, p.surface, p.pull);
    if (p.pull) q("hanger").innerHTML = hangerArt(p.pull.hanging);
    known = { slope: p.slope, slabs: p.slabs, surface: p.surface, bench, hanging, parcel, at };
  }
  const { at } = known;
  const time = p.time();
  const now = p.run.at(time ?? 0);
  const x = time === null ? p.start : now.x;
  const [o, m] = [at(0, 0, 0), at(x, 0, 0)];
  const trolley = q("trolley");
  trolley.setAttribute(
    "transform",
    `translate(${(m[0] - o[0]).toFixed(2)} ${(m[1] - o[1]).toFixed(2)})`,
  );
  trolley.dataset.at = x.toFixed(3);
  // The wheels turn as far as it rolls.
  const turned = (x * PER_METRE) / WHEEL;
  trolley.querySelector("[data-spokes]")!.setAttribute(
    "d",
    [0.035, 0.115]
      .flatMap((s) =>
        [0, 1, 2].map((k) => {
          const a = turned + (k * Math.PI) / 3;
          const [ds, dn] = [(WHEEL * 0.55 * Math.cos(a)) / PER_METRE, -WHEEL * 0.55 * Math.sin(a)];
          return pathOf([at(s - ds, 9.8, WHEEL - dn), at(s + ds, 9.8, WHEEL + dn)]);
        }),
      )
      .join(""),
  );

  // The hanger is as high above the sand as the trolley has yet to go, and the pulley turns with it.
  const falls = Math.max(0, PULL_SETUP.landing - x) * PER_METRE;
  if (p.pull) {
    const [low, high] = [free(0, 0, 0), free(0, 0, falls)];
    const hanger = q("hanger");
    hanger.setAttribute("transform", `translate(0 ${(high[1] - low[1]).toFixed(2)})`);
    hanger.dataset.up = (falls / PER_METRE).toFixed(3);
    const slack = Math.max(0, x - PULL_SETUP.landing) * PER_METRE;
    q("thread").innerHTML =
      `<path class="tr-thread" data-slack="${slack > 0.5}" d="${threadAt(at, x, falls, slack)}"/>`;
    const { pulley } = PULL_LAYOUT;
    const spun = -(Math.min(x, PULL_SETUP.landing) * PER_METRE) / pulley.r;
    q("pulley").innerHTML = `<path class="tr-pulley-spokes" d="${[0, 1, 2]
      .map((k) => {
        const a = spun + (k * Math.PI) / 3;
        const [du, dz] = [pulley.r * 0.8 * Math.cos(a), pulley.r * 0.8 * Math.sin(a)];
        return pathOf([
          free(pulley.u - du, 2.7, pulley.z - dz),
          free(pulley.u + du, 2.7, pulley.z + dz),
        ]);
      })
      .join(
        "",
      )}"/><circle class="tr-axle" cx="${f1(free(pulley.u, 2.8, pulley.z)[0])}" cy="${f1(free(pulley.u, 2.8, pulley.z)[1])}" r="1.8"/>`;
  }

  // A dot for every tenth of a second, on the ramp's front edge, where the trolley's back was.
  let marks = "";
  if (p.layers.marks && time !== null) {
    const last = Math.min(time, p.run.ends);
    for (let i = 0; i * TROLLEY_SETUP.every <= last + 1e-9; i++) {
      const [mx, my] = at(p.run.at(i * TROLLEY_SETUP.every).x, WIDE + 0.2, -THICK / 2);
      marks += `M${f1(mx)} ${f1(my)}h0`;
    }
  }
  q("marks").innerHTML = marks && `<path class="tr-marks" d="${marks}"/>`;

  let over = "";
  if (p.layers.arrows && time !== null) {
    const middle = x + TROLLEY_SETUP.body / 2;
    const riding = p.pull
      ? (PULL_SETUP.discs - p.pull.hanging) * 1.8 + (p.pull.parcel ? 13 : 0)
      : 0;
    const lift = 16 + p.slabs * 3.4 + riding;
    // 1 m/s is drawn 30 cm long, and 1 m/s² 12 cm.
    over +=
      arrow(at(middle, 0, lift + 5), at(middle + now.v * 0.3, 0, lift + 5), "tr-v") +
      arrow(at(middle, 0, lift + 12), at(middle + now.a * 0.12, 0, lift + 12), "tr-a");
  }
  if (p.layers.labels) {
    const places: Record<string, Flat> = {
      trolley: at(x + 0.075, 0, 13 + p.slabs * 3.4),
      ramp: at(1.6, 0, 0),
      sensor: at(0.045, 0, 21),
    };
    if ("stand" in L) places.stand = iso([L.stand.x, -L.stand.u, L.stand.tall], P);
    if (p.pull) {
      const { pulley, sand } = PULL_LAYOUT;
      places.pulley = free(pulley.u - 3, 0, pulley.z + pulley.r + 1);
      places.hanger = free(pulley.u + pulley.r, 0, sand + falls + STEM);
      places.tray = free(pulley.u - 8, 15, sand - 3);
    }
    for (const [group, letter] of Object.entries(p.letters)) {
      const spot = places[group];
      if (!spot) continue;
      const [ax, ay] = spot;
      const ty = Math.max(8, ay - 24);
      over += `<path class="iso-line" data-tone="mid" d="${pathOf([
        [ax, ay],
        [ax, ty + 6],
      ])}"/><rect class="tr-letter-box" x="${f1(ax - 6)}" y="${f1(ty - 6)}" width="12" height="12"/><text class="tr-letter" x="${f1(ax)}" y="${f1(ty + 3.5)}">${letter}</text>`;
    }
  }
  const top = svg.querySelector("[data-over]")!;
  if (over || top.firstChild) top.innerHTML = over;
  return known;
}

export function TrolleyFigure(props: TrolleyFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const known = useRef<Known>(undefined);
  const { start, slope, pick, hear } = props;
  const bench = benchOf(props);
  const { L } = bench;
  // With the thread, it must start before the hanging mass has landed.
  const furthest = props.pull ? PULL_SETUP.landing - 0.2 : TROLLEY_SETUP.bottom - 0.1;

  useLayoutEffect(() => {
    latest.current = props;
    const host = stage.current;
    if (!host) return;
    // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline
    // once. It is generated by build.mjs from the kit (no user input reaches it).
    if (!host.querySelector("svg") || known.current?.bench !== bench) {
      host.innerHTML = bench.svg;
      known.current = undefined;
      const over = document.createElementNS("http://www.w3.org/2000/svg", "g");
      over.setAttribute("data-over", "");
      over.setAttribute("aria-hidden", "true");
      host.querySelector("svg")!.appendChild(over);
    }
    known.current = draw(host.querySelector("svg")!, props, known.current);
  });
  useEffect(
    () =>
      hear(() => {
        const svg = stage.current?.querySelector("svg");
        if (svg) known.current = draw(svg, latest.current, known.current);
      }),
    [hear],
  );

  // Choosing a legend entry picks its part out.
  useEffect(() => {
    const svg = stage.current?.querySelector("svg");
    if (!svg) return;
    svg.toggleAttribute("data-pick", pick !== null);
    for (const el of svg.querySelectorAll<SVGGElement>(".tr-part"))
      el.toggleAttribute("data-picked", el.dataset.piece === pick);
  }, [pick, bench]);

  const set = (metres: number) => props.onStart(clamp(metres, TROLLEY_SETUP.top + 0.05, furthest));
  const drag = useRef<{ id: number; x: number; y: number; from: number } | null>(null);
  return (
    <div
      ref={stage}
      className="iso-stage tr-stage"
      tabIndex={0}
      role="slider"
      aria-label={props.label}
      aria-valuemin={(TROLLEY_SETUP.top + 0.05) * 100}
      aria-valuemax={Math.round(furthest * 100)}
      aria-valuenow={Math.round(start * 100)}
      aria-valuetext={props.valueText}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: start };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        // Only the movement along the ramp counts, as it lies on the page.
        const at = placer(slope, bench);
        const [a, b] = [at(0, 0, 0), at(1, 0, 0)];
        const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
        const scale = L.width / (stage.current?.getBoundingClientRect().width || 1);
        const by = ((e.clientX - d.x) * ux + (e.clientY - d.y) * uy) * scale;
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 3)
          set(d.from + by / (ux * ux + uy * uy));
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerCancel={() => (drag.current = null)}
      onKeyDown={(e) => {
        const by = e.shiftKey ? 0.1 : 0.01;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") set(start + by);
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") set(start - by);
        else if (e.key === "Home") set(0);
        else if (e.key === "End") set(TROLLEY_SETUP.long);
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
