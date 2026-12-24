"use client";

/**
 * A siren that goes past a microphone, live (Simulations, ADRs 0049 and 0068): the Anatomy figure
 * from figures/moving-siren/build.mjs, answering the model in @pa/physics. The static parts are the
 * audited drawing (art.ts); this layer draws what moves: the siren on its sledge, the rings of sound
 * it has sent out, the microphone with its meter, and what is measured.
 *
 * It is controlled: the screen owns the set-up and the clock, and this reports what the visitor does
 * to the drawing (pulls the siren's arrow, moves the microphone, lets it go).
 */
import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties } from "react";

import { iso, pathOf, type Flat, type Projection } from "../sonometer/project";
import { SIREN_LAYOUT as L, SIREN_SVG } from "./art";

/**
 * Where the siren comes in and goes out, m from the microphone, and how many waves go by from one
 * ring to the next: few enough that a ring is never drawn past the next one between two frames.
 */
export const SIREN_SETUP = { from: -80, to: 80, waves: 40 } as const;

export interface SirenFigureProps {
  /** Its own pitch, Hz, and its speed, m/s. */
  readonly pitch: number;
  readonly speed: number;
  /** How far the microphone is from the track, m. */
  readonly aside: number;
  /** The speed of sound, m/s. */
  readonly sound: number;
  /** The pitch at the microphone, Hz, some seconds after the siren came in. */
  readonly heard: (seconds: number) => number;
  /** From one ring to the next, along the track, in front of the siren and behind it, in words. */
  readonly gaps: readonly [string, string];
  /** Seconds since it was let go, or null while it is held. */
  readonly time: () => number | null;
  /** Calls back at every frame, and gives back how to stop. */
  readonly hear: (draw: () => void) => () => void;
  readonly layers: { readonly waves: boolean; readonly gaps: boolean; readonly labels: boolean };
  readonly pick: string | null;
  readonly letters: Readonly<Record<string, string>>;
  readonly label: string;
  /** The siren's handle and the microphone's: names, and where they are in words. */
  readonly names: readonly [string, string];
  readonly words: readonly [string, string];
  readonly limits: {
    readonly speed: readonly [number, number];
    readonly aside: readonly [number, number];
  };
  readonly onSpeed: (speed: number) => void;
  readonly onAside: (metres: number) => void;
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

/** The microphone on its stand and the meter it is plugged into, nearer the viewer, at the track's middle line. */
const MICROPHONE = (() => {
  const [head, foot] = [24, at(0, 0, 15)];
  const legs = [
    [-6, 3],
    [6, 3],
    [0, -6],
  ]
    .map(([u, x]) => pathOf([foot, at(u!, x!, 0)]))
    .join("");
  return (
    `<path class="dp-shade" d="${quad([at(12, 24, 0), at(66, 24, 0), at(69, 28, 0), at(14, 28, 0)])}"/>` +
    `<path class="dp-lead" d="M${at(0, 0, 17).map(f1).join(" ")}C${at(4, 0, 6).map(f1).join(" ")} ${at(6, 12, 2).map(f1).join(" ")} ${at(12, 20, 4).map(f1).join(" ")}"/>` +
    `<path class="dp-legs" d="${legs}${pathOf([foot, at(0, 0, head - 3)])}"/>` +
    dot(at(0, 0, head), 7, "dp-foam") +
    dot(at(-1.2, 0, head + 1.4), 2.2, "dp-foam-light") +
    box([12, 66], [14, 24], [0, 19], "dp-case") +
    `<path class="dp-screen" d="${quad([at(15, 24.1, 3), at(63, 24.1, 3), at(63, 24.1, 16.5), at(15, 24.1, 16.5)])}"/>` +
    (([x, y]) =>
      `<text class="dp-digits" data-digits="heard" x="${f1(x)}" y="${f1(y + 6.5)}"></text>`)(
      at(39, 24.1, 9.7),
    )
  );
})();

function arrow(from: Flat, to: Flat) {
  const long = to[0] - from[0];
  if (long < 3) return "";
  const head = Math.min(8, long);
  const [x, y] = to;
  return `<g class="dp-arrow"><path d="${pathOf([from, [x - head, y]])}"/><path class="dp-head" d="${pathOf([to, [x - head, y - 4.5], [x - head, y + 4.5]], true)}"/></g>`;
}

/** The outline of the board's top, which the rings are kept on. */
const EDGE = quad([
  at(-field.long * per - 6, field.far * per, 0),
  at(field.long * per + 6, field.far * per, 0),
  at(field.long * per + 6, field.near * per, 0),
  at(-field.long * per - 6, field.near * per, 0),
]);
/** The furthest a ring can still touch the board, m. */
const FURTHEST = Math.hypot(field.long - SIREN_SETUP.from + 3, field.near);

function draw(host: HTMLElement, p: SirenFigureProps) {
  const svg = host.querySelector("svg")!;
  const q = (name: string) => svg.querySelector<SVGGElement>(`[data-draw="${name}"]`)!;
  const t = p.time() ?? 0;
  const now = SIREN_SETUP.from + p.speed * t;
  const siren = q("siren");
  siren.setAttribute("transform", `translate(${(now * ALONG).toFixed(2)} 0)`);
  siren.dataset.at = now.toFixed(2);
  const microphone = q("microphone");
  microphone.setAttribute("transform", `translate(0 ${(p.aside * TOWARD).toFixed(2)})`);
  const digits = microphone.querySelector('[data-digits="heard"]')!;
  const words = `${p.heard(t).toFixed(0)} Hz`;
  if (digits.textContent !== words) digits.textContent = words;

  // A ring for every so many waves, each round the place the siren was when it left.
  const every = SIREN_SETUP.waves / p.pitch;
  const rings: { x: number; r: number }[] = [];
  for (let n = Math.floor(t / every); ; n--) {
    const age = t - n * every;
    const r = p.sound * age;
    if (r > FURTHEST) break;
    rings.push({ x: now - p.speed * age, r });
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

  let over = arrow(at(now * per + 15, 0, 9), at((now + p.speed * PER_SPEED) * per + 15, 0, 9));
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
  const spots: Flat[] = [at(now * per, 0, 12), at(0, p.aside * per, 12)];
  if (p.layers.labels) {
    const places: Record<string, Flat> = {
      siren: at(now * per - 6, 0, 24),
      microphone: at(0, p.aside * per, 29),
      meter: at(60, p.aside * per + 18, 19),
      track: at(180, 0, 3),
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
  spots.forEach(([x, y], i) => {
    const handle = host.querySelector<HTMLElement>(`[data-handle="${i}"]`);
    if (!handle) return;
    handle.style.left = `${((x / L.width) * 100).toFixed(2)}%`;
    handle.style.top = `${((y / L.height) * 100).toFixed(2)}%`;
  });
}

export function SirenFigure(props: SirenFigureProps) {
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
      host.innerHTML = SIREN_SVG;
      const svg = host.querySelector("svg")!;
      const over = document.createElementNS("http://www.w3.org/2000/svg", "g");
      over.setAttribute("data-over", "");
      over.setAttribute("aria-hidden", "true");
      svg.appendChild(over);
      svg.querySelector('[data-draw="waves"]')!.innerHTML =
        `<clipPath id="${clip}"><path d="${EDGE}"/></clipPath><path class="dp-rings" data-rings="" clip-path="url(#${clip})"/>`;
      svg.querySelector('[data-draw="siren"]')!.innerHTML = SIREN;
      svg.querySelector('[data-draw="microphone"]')!.innerHTML = MICROPHONE;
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
      el.toggleAttribute(
        "data-picked",
        el.dataset.piece === pick || (pick === "meter" && el.dataset.piece === "microphone"),
      );
  }, [pick]);

  const kinds = ["speed", "aside"] as const;
  const values = { speed: props.speed, aside: props.aside };
  const set = (kind: "speed" | "aside", value: number) => {
    const [lo, hi] = props.limits[kind];
    (kind === "speed" ? props.onSpeed : props.onAside)(Math.min(hi, Math.max(lo, value)));
  };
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
      {kinds.map((kind, i) => (
        <div
          key={kind}
          data-handle={i}
          className="dp-handle"
          data-kind={kind}
          tabIndex={0}
          role="slider"
          aria-orientation={kind === "speed" ? "horizontal" : "vertical"}
          aria-label={props.names[i]}
          aria-valuemin={props.limits[kind][0]}
          aria-valuemax={props.limits[kind][1]}
          aria-valuenow={values[kind]}
          aria-valuetext={props.words[i]}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: values[kind] };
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
              kind,
              d.from +
                (kind === "speed" ? (dx * scale) / ALONG / PER_SPEED : (dy * scale) / TOWARD),
            );
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={(e) => {
            const by = (e.shiftKey ? 10 : 1) * (kind === "aside" ? -1 : 1);
            // Down brings the microphone nearer the viewer, and so further from the track.
            if (e.key === "ArrowRight") set(kind, values[kind] + Math.abs(by));
            else if (e.key === "ArrowLeft") set(kind, values[kind] - Math.abs(by));
            else if (e.key === "ArrowUp") set(kind, values[kind] + by);
            else if (e.key === "ArrowDown") set(kind, values[kind] - by);
            else if (e.key === "Home") set(kind, -Infinity);
            else if (e.key === "End") set(kind, Infinity);
            else if (e.key === " " || e.key === "Enter") props.onRelease();
            else return;
            e.preventDefault();
          }}
        />
      ))}
    </div>
  );
}
