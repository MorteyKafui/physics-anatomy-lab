"use client";

/**
 * The Doppler effect, live (Simulations, ADRs 0049 and 0068): the Anatomy figure
 * from figures/doppler-effect/build.mjs, answering the model in @pa/physics. The static parts are the
 * audited drawing (art.ts); this layer draws what moves: the siren and the microphone on their
 * sledges, the rings of sound the siren has sent out, the meter's number, and what is measured.
 *
 * It is controlled: the screen owns the set-up and the clock, and this reports what the visitor does
 * to the drawing (pulls either one's arrow, moves the microphone aside, lets them go).
 */
import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { DOPPLER_LAYOUT as L, DOPPLER_SVG } from "./art";

/**
 * How many waves go by from one ring to the next: few enough that a ring is never drawn past the
 * next one between two frames. And how near the two may come on one line, and how far out they may
 * go, m.
 */
export const DOPPLER_SETUP = { waves: 40, near: 24, end: 85 } as const;

/** Something that moves along the track: where it starts, m, and its speed to the right, m/s. */
export interface Rider {
  readonly from: number;
  readonly speed: number;
}
/** A part the visitor moves by hand. */
export interface DopplerHandle {
  readonly id: "siren" | "microphone" | "aside";
  readonly name: string;
  readonly words: string;
  readonly value: number;
  readonly limits: readonly [number, number];
}

export interface DopplerFigureProps {
  /** The siren's own pitch, Hz. */
  readonly pitch: number;
  readonly siren: Rider;
  /** The way the siren's horn points: right, or left. */
  readonly faces: 1 | -1;
  readonly microphone: Rider;
  /** How far the microphone stands to the side of the track, m; on the track it rides a sledge. */
  readonly aside: number;
  /** The speed of sound, m/s. */
  readonly sound: number;
  /** What the meter says some seconds after they are let go: the pitch at the microphone, "767 Hz". */
  readonly heard: (seconds: number) => string;
  /**
   * For a siren faster than sound: the cone its waves pile up on, from its edge to the track, radians
   * and in words; and when it reaches the microphone, s.
   */
  readonly cone?: { readonly angle: number; readonly words: string; readonly boom: number };
  /** From one ring to the next, along the track, on the right of the siren and on its left. */
  readonly gaps: readonly [string, string];
  /** Seconds since they were let go, or null while they are held. */
  readonly time: () => number | null;
  /** Calls back at every frame, and gives back how to stop. */
  readonly hear: (draw: () => void) => () => void;
  readonly layers: { readonly waves: boolean; readonly gaps: boolean; readonly labels: boolean };
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  readonly handles: readonly DopplerHandle[];
  readonly onHandle: (id: DopplerHandle["id"], value: number) => void;
  readonly onRelease: () => void;
}

const P = L.P as unknown as Projection;
const { per, field } = L;
const f1 = (v: number) => v.toFixed(1);
/** Units along the track, toward the viewer and up. */
const at = (u: number, x: number, z: number): Flat => iso([x, -u, z], P);
const quad = (points: Flat[]) => pathOf(points, true);
const ORIGIN = at(0, 0, 0);
/** Pixels to a metre along the track, and to a metre toward the viewer, on the ground. */
const ALONG = at(per, 0, 0)[0] - ORIGIN[0];
const TOWARD = at(0, per, 0)[1] - ORIGIN[1];
/** Metres of arrow for each m/s. */
const PER_SPEED = 0.2;
/** The same for a siren faster than sound, whose arrow would run off the board. */
const PER_SPEED_FAST = 0.025;
/** How long the boom is seen at the microphone, s of the apparatus's time; the meter says it so long. */
export const BOOM_LASTS = 0.03;
/** From the siren back to where its cone's angle is marked, m, and its edges, beyond the board. */
const [MARK, EDGES] = [16, 400];
/** How far from the siren's middle its sledge and horn reach, m. */
const CLEAR = 9;

const box = (
  [u0, u1]: readonly [number, number],
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  cls: string,
) =>
  `<path class="${cls}" data-side="top" d="${quad([at(u0, x0, z1), at(u1, x0, z1), at(u1, x1, z1), at(u0, x1, z1)])}"/>` +
  `<path class="${cls}" data-side="front" d="${quad([at(u0, x1, z0), at(u1, x1, z0), at(u1, x1, z1), at(u0, x1, z1)])}"/>`;
const dot = ([x, y]: Flat, r: number, cls: string) =>
  `<circle class="${cls}" cx="${f1(x)}" cy="${f1(y)}" r="${r}"/>`;

/** The siren on its sledge, with its middle at the microphone: moved from there. */
const SIREN = (() => {
  const wheel = (u: number) =>
    dot(at(u, 5.4, 4.4), 4, "dp-wheel") + dot(at(u, 5.6, 4.4), 1.3, "dp-hub");
  // The horn, along the track: a throat, a flare, and its open mouth seen a little from behind.
  const [z, x] = [16.5, 0];
  const ring = (u: number, r: number) =>
    Array.from({ length: 20 }, (_, i) => {
      const a = (i / 20) * Math.PI * 2;
      return at(u + r * 0.22 * Math.cos(a), x, z + r * Math.sin(a));
    });
  const flare = [
    [-1, 1.8],
    [4, 2.3],
    [8, 3.6],
    [11, 5.6],
    [12.5, 7.4],
  ] as const;
  const horn = quad([
    ...flare.map(([u, r]) => at(u, x, z + r)),
    ...[...flare].reverse().map(([u, r]) => at(u, x, z - r)),
  ]);
  return (
    `<path class="dp-shade" d="${quad([at(-13, 6, 0), at(16, 6, 0), at(18, 10, 0), at(-11, 10, 0)])}"/>` +
    box([-13, 13], [-5, 5], [5, 9], "dp-red") +
    `<path class="dp-stripe" d="${pathOf([at(-12.6, 5.1, 7), at(12.6, 5.1, 7)])}"/>` +
    wheel(-8) +
    wheel(8) +
    box([-11, 0], [-4, 4], [9, 20], "dp-red") +
    `<path class="dp-stripe" d="${pathOf([at(-10.6, 4.1, 12), at(-0.4, 4.1, 12)])}"/>` +
    `<path class="dp-horn" d="${horn}"/><path class="dp-mouth" d="${quad(ring(12.5, 7.4))}"/>` +
    box([-7.5, -3.5], [-2, 2], [20, 21], "dp-steel") +
    `<path class="dp-lamp" d="${quad([at(-7, 0, 21), at(-6.6, 0, 25), at(-4.4, 0, 25), at(-4, 0, 21)])}"/>`
  );
})();

/** The microphone, at the middle: on a tripod beside the track, or on a sledge of its own on it. */
function microphoneArt(rides: boolean): string {
  const head = rides ? 27 : 24;
  const foot = at(0, 0, rides ? 9 : 15);
  const wheel = (u: number) =>
    dot(at(u, 5.4, 4.4), 4, "dp-wheel") + dot(at(u, 5.6, 4.4), 1.3, "dp-hub");
  const legs = [
    [-6, 3],
    [6, 3],
    [0, -6],
  ]
    .map(([u, x]) => pathOf([foot, at(u!, x!, 0)]))
    .join("");
  return (
    (rides
      ? `<path class="dp-shade" d="${quad([at(-13, 6, 0), at(13, 6, 0), at(15, 10, 0), at(-11, 10, 0)])}"/>` +
        box([-13, 13], [-5, 5], [5, 9], "dp-blue") +
        `<path class="dp-stripe" d="${pathOf([at(-12.6, 5.1, 7), at(12.6, 5.1, 7)])}"/>` +
        wheel(-8) +
        wheel(8)
      : "") +
    `<path class="dp-legs" d="${rides ? "" : legs}${pathOf([foot, at(0, 0, head - 3)])}"/>` +
    dot(at(0, 0, head), 7, "dp-foam") +
    dot(at(-1.2, 0, head + 1.4), 2.2, "dp-foam-light")
  );
}

/** The meter, which hears the microphone by radio: it stays where it is. */
const METER = { u: 154, x: 68 };
const METER_ART = (() => {
  const { u, x } = METER;
  const [cx, cy] = at(u, x + 5.1, 9.7);
  return (
    `<path class="dp-shade" d="${quad([at(u - 27, x + 5, 0), at(u + 27, x + 5, 0), at(u + 30, x + 9, 0), at(u - 25, x + 9, 0)])}"/>` +
    `<path class="dp-aerial" d="${pathOf([at(u + 23, x - 3, 19), at(u + 23, x - 3, 34)])}"/>` +
    box([u - 27, u + 27], [x - 5, x + 5], [0, 19], "dp-case") +
    `<path class="dp-screen" d="${quad([at(u - 24, x + 5.1, 3), at(u + 24, x + 5.1, 3), at(u + 24, x + 5.1, 16.5), at(u - 24, x + 5.1, 16.5)])}"/>` +
    `<text class="dp-digits" data-digits="heard" x="${f1(cx)}" y="${f1(cy + 6.5)}"></text>`
  );
})();

function arrow(from: Flat, to: Flat) {
  const long = Math.abs(to[0] - from[0]);
  if (long < 3) return "";
  const way = Math.sign(to[0] - from[0]);
  const head = Math.min(8, long) * way;
  const [x, y] = to;
  return `<g class="dp-arrow"><path d="${pathOf([from, [x - head, y]])}"/><path class="dp-head" d="${pathOf([to, [x - head, y - 4.5], [x - head, y + 4.5]], true)}"/></g>`;
}

/** The board's top, which the rings are kept on: seen from the front, it is a plain rectangle. */
const EDGE = (() => {
  const [x, y] = at(-field.long * per - 6, field.far * per, 0);
  const [right, bottom] = at(field.long * per + 6, field.near * per, 0);
  return `x="${f1(x)}" y="${f1(y)}" width="${f1(right - x)}" height="${f1(bottom - y)}"`;
})();
/** The furthest a ring can still touch the board, m. */
const FURTHEST = Math.hypot(field.long + DOPPLER_SETUP.end + 3, field.near);

function draw(host: HTMLElement, p: DopplerFigureProps) {
  const svg = host.querySelector("svg")!;
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-draw="${name}"]`)!;
  const t = p.time() ?? 0;
  const { speed } = p.siren;
  const now = p.siren.from + speed * t;
  const ear = p.microphone.from + p.microphone.speed * t;
  const siren = q("siren");
  const along = now * ALONG;
  siren.setAttribute(
    "transform",
    p.faces > 0
      ? `translate(${along.toFixed(2)} 0)`
      : `translate(${(2 * ORIGIN[0] + along).toFixed(2)} 0) scale(-1 1)`,
  );
  siren.dataset.at = now.toFixed(2);
  const microphone = q("microphone");
  const rides = String(p.aside === 0);
  if (microphone.dataset.rides !== rides) {
    microphone.innerHTML = microphoneArt(p.aside === 0);
    microphone.dataset.rides = rides;
  }
  microphone.setAttribute(
    "transform",
    `translate(${(ear * ALONG).toFixed(2)} ${(p.aside * TOWARD).toFixed(2)})`,
  );
  microphone.dataset.at = ear.toFixed(2);
  const digits = svg.querySelector('[data-digits="heard"]')!;
  const words = p.heard(t);
  if (digits.textContent !== words) digits.textContent = words;

  // A ring for every so many waves, each round the place the siren was when it left.
  const every = DOPPLER_SETUP.waves / p.pitch;
  const rings: { x: number; r: number }[] = [];
  // Faster than sound, a wave leaves the board only once the siren has drawn it off the far end.
  const furthest = p.cone ? (p.sound * (now + field.long)) / (Math.abs(speed) - p.sound) : FURTHEST;
  for (let n = Math.floor(t / every); ; n--) {
    const age = t - n * every;
    const r = p.sound * age;
    if (r > furthest) break;
    rings.push({ x: now - speed * age, r });
  }
  let d = "";
  if (p.layers.waves)
    for (const { x, r } of rings) {
      if (r < 1) continue;
      const [cx, rx, ry] = [ORIGIN[0] + x * ALONG, r * ALONG, r * TOWARD];
      const y = f1(ORIGIN[1]);
      d += `M${f1(cx - rx)} ${y}A${f1(rx)} ${f1(ry)} 0 1 1 ${f1(cx + rx)} ${y}A${f1(rx)} ${f1(ry)} 0 1 1 ${f1(cx - rx)} ${y}`;
    }
  svg.querySelector("[data-rings]")!.setAttribute("d", d);
  /** A place on the ground so far back from the siren, at an angle to the track. */
  const behind = (far: number, angle: number): Flat => [
    ORIGIN[0] + (now - far * Math.cos(angle)) * ALONG,
    ORIGIN[1] + far * Math.sin(angle) * TOWARD,
  ];
  svg
    .querySelector("[data-cone]")!
    .setAttribute(
      "d",
      p.cone && p.layers.waves
        ? pathOf([behind(EDGES, p.cone.angle), behind(0, 0), behind(EDGES, -p.cone.angle)])
        : "",
    );

  // Each one's arrow, from its leading end.
  const speedOf = (place: number, v: number, z: number) => {
    const nose = place * per + Math.sign(v) * 15;
    const scale = p.cone ? PER_SPEED_FAST : PER_SPEED;
    return arrow(at(nose, 0, z), at(nose + v * scale * per, 0, z));
  };
  let over = speedOf(now, speed, 9) + speedOf(ear, p.microphone.speed, 9);
  if (p.layers.gaps) {
    const lift = 34;
    for (const [way, text] of [
      [1, p.gaps[0]],
      [-1, p.gaps[1]],
    ] as const) {
      // Where the rings cross the track on this side: the first two clear of the sledge.
      const cross = rings.map(({ x, r }) => x + way * r);
      const i = cross.findIndex((x) => way * (x - now) > CLEAR);
      const [near, far] = [cross[i], cross[i + 1]];
      if (near === undefined || far === undefined || Math.abs(far) > field.long) continue;
      const [a, b] = way > 0 ? [near, far] : [far, near];
      const [l, r] = [at(a * per, 0, 0), at(b * per, 0, 0)];
      const y = l[1] - lift;
      over +=
        `<path class="dp-span" d="${pathOf([l, [l[0], y]])}${pathOf([r, [r[0], y]])}${pathOf([
          [l[0], y],
          [r[0], y],
        ])}"/>` +
        `<text class="dp-value" x="${f1((l[0] + r[0]) / 2)}" y="${f1(y - 5)}">${text}</text>`;
    }
  }
  if (p.cone && p.layers.gaps) {
    const { angle, words: said } = p.cone;
    const arc = Array.from({ length: 13 }, (_, i) => behind(MARK, (angle * i) / 12));
    const [beside, y] = behind(MARK + 9, angle / 2);
    // On the board, also while the siren waits at its left-hand end.
    const x = Math.max(at((14 - field.long) * per, 0, 0)[0], beside);
    over +=
      `<path class="dp-span" d="${pathOf([behind(MARK + 4, 0), behind(0, 0), behind(MARK + 4, angle)])}${pathOf(arc)}"/>` +
      `<text class="dp-value" data-angle="" x="${f1(x)}" y="${f1(y + (x > beside ? 26 : 5))}">${said}</text>`;
  }
  const since = p.cone ? t - p.cone.boom : -1;
  if (since >= 0 && since < BOOM_LASTS && p.time() !== null) {
    // Every wave on the cone at once: strokes that fly out from the microphone and are gone.
    const [x, y] = at(ear * per, p.aside * per, p.aside ? 24 : 27);
    const out = 14 + (since / BOOM_LASTS) * 16;
    const strokes = Array.from({ length: 12 }, (_, i): string => {
      const a = (i / 12) * Math.PI * 2;
      const from = (far: number): Flat => [x + far * Math.cos(a), y + far * Math.sin(a)];
      return pathOf([from(out), from(out + (i % 2 ? 9 : 15))]);
    });
    over += `<path class="dp-boom" data-boom="" d="${strokes.join("")}"/>`;
  }
  const spots: Record<DopplerHandle["id"], Flat> = {
    siren: at(now * per, 0, 12),
    microphone: at(ear * per, 0, 14),
    aside: at(ear * per, p.aside * per, 12),
  };
  if (p.layers.labels) {
    const places: Record<string, Flat> = {
      siren: at(now * per - 6, 0, 24),
      microphone: at(ear * per, p.aside * per, p.aside ? 29 : 32),
      meter: at(METER.u - 14, METER.x, 19),
      track: at(190, 0, 3),
    };
    for (const [group, letter] of Object.entries(p.letters)) {
      const place = places[group];
      if (!place) continue;
      const [x, y] = place;
      const ty = y - 24;
      over += `<path class="dp-leader" d="${pathOf([
        [x, y],
        [x, ty + 7],
      ])}"/><rect class="dp-letter-box" x="${f1(x - 7)}" y="${f1(ty - 7)}" width="14" height="14"/><text class="dp-letter" x="${f1(x)}" y="${f1(ty + 3.6)}">${letter}</text>`;
    }
  }
  svg.querySelector("[data-over]")!.innerHTML = over;
  for (const { id } of p.handles) {
    const handle = host.querySelector<HTMLElement>(`[data-handle="${id}"]`);
    if (!handle) continue;
    const [x, y] = spots[id];
    handle.style.left = `${((x / L.width) * 100).toFixed(2)}%`;
    handle.style.top = `${((y / L.height) * 100).toFixed(2)}%`;
  }
}

export function DopplerFigure(props: DopplerFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const clip = `dp-${useId().replace(/[^\w]/g, "")}`;
  const { pick, hear } = props;

  useLayoutEffect(() => {
    latest.current = props;
    const host = art.current;
    if (!host || !stage.current) return;
    // The drawing arrives with this script, not in the page's HTML as well, so it is kept offline
    // once. It is generated by build.mjs from the kit (no user input reaches it).
    if (!host.querySelector("svg")) {
      host.innerHTML = DOPPLER_SVG;
      const svg = host.querySelector("svg")!;
      const over = document.createElementNS("http://www.w3.org/2000/svg", "g");
      over.setAttribute("data-over", "");
      over.setAttribute("aria-hidden", "true");
      svg.appendChild(over);
      svg.querySelector('[data-draw="waves"]')!.innerHTML =
        `<clipPath id="${clip}"><rect ${EDGE}/></clipPath><g clip-path="url(#${clip})"><path class="dp-cone" data-cone=""/><path class="dp-rings" data-rings=""/></g>`;
      svg.querySelector('[data-draw="siren"]')!.innerHTML = SIREN;
      svg.querySelector('[data-draw="meter"]')!.innerHTML = METER_ART;
    }
    draw(stage.current, props);
  });
  useEffect(
    () =>
      hear(() => {
        if (stage.current?.querySelector("svg")) draw(stage.current, latest.current);
      }),
    [hear],
  );

  // Choosing a legend entry picks its part out.
  useEffect(() => {
    const svg = art.current?.querySelector("svg");
    if (!svg) return;
    svg.toggleAttribute("data-pick", pick !== null);
    for (const el of svg.querySelectorAll<SVGGElement>(".dp-part"))
      el.toggleAttribute("data-picked", el.dataset.piece === pick);
  }, [pick]);

  const set = ({ id, limits: [lo, hi] }: DopplerHandle, value: number) =>
    props.onHandle(id, Math.min(hi, Math.max(lo, value)));
  const drag = useRef<{ id: number; x: number; y: number; from: number } | null>(null);
  return (
    <div
      ref={stage}
      className="iso-stage dp-stage"
      role="group"
      aria-label={props.label}
      // Sized from the start, so nothing moves when the drawing is put in.
      style={
        { aspectRatio: `${L.width} / ${L.height}`, "--iso-ar": L.width / L.height } as CSSProperties
      }
    >
      <div ref={art} />
      {props.handles.map((h) => {
        const aside = h.id === "aside";
        // Its arrow points the way it moves, so pulling that way makes it faster.
        const way = Math.sign(props[h.id === "siren" ? "siren" : "microphone"].speed) || 1;
        return (
          <div
            key={h.id}
            data-handle={h.id}
            className="dp-handle"
            tabIndex={0}
            role="slider"
            aria-orientation={aside ? "vertical" : "horizontal"}
            aria-label={h.name}
            aria-valuemin={h.limits[0]}
            aria-valuemax={h.limits[1]}
            aria-valuenow={h.value}
            aria-valuetext={h.words}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: h.value };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d || d.id !== e.pointerId) return;
              const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
              if (Math.hypot(dx, dy) < 4) return;
              const scale = L.width / (stage.current?.getBoundingClientRect().width || 1);
              // The arrow's tip, or the microphone's foot, keeps up with the finger.
              set(
                h,
                d.from + (aside ? (dy * scale) / TOWARD : (way * dx * scale) / ALONG / PER_SPEED),
              );
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onKeyDown={(e) => {
              const by = e.shiftKey ? 10 : 1;
              // Down brings the microphone nearer the viewer, and so further from the track.
              const down = aside ? 1 : -1;
              if (e.key === "ArrowRight") set(h, h.value + by);
              else if (e.key === "ArrowLeft") set(h, h.value - by);
              else if (e.key === "ArrowDown") set(h, h.value + down * by);
              else if (e.key === "ArrowUp") set(h, h.value - down * by);
              else if (e.key === "Home") set(h, -Infinity);
              else if (e.key === "End") set(h, Infinity);
              else if (e.key === " " || e.key === "Enter") props.onRelease();
              else return;
              e.preventDefault();
            }}
          />
        );
      })}
    </div>
  );
}
