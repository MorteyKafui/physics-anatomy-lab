/**
 * The magnet and coil's numbers, all from @pa/physics (AGENTS.md rule 1): the flux through the coil,
 * its e.m.f. and its current as the magnet goes through, and a coil turned in a field. Kept apart from
 * React so it is tested on its own. The screen works in metres a second, turns and millitesla.
 */
import { COIL, LOOP, MAGNET, REACH } from "@pa/apparatus/magnet-and-coil";
import {
  barFlux,
  barFluxSlope,
  coilCurrent,
  coilInductance,
  generatorAt,
  ringMutual,
  type BarMagnet,
} from "@pa/physics";

export type Look = "push" | "turn";
export interface CoilState {
  readonly look: Look;
  /** m/s. */
  readonly speed: number;
  readonly turns: number;
  /** The south pole goes in first. */
  readonly south: boolean;
  /** The switch is open, so no current can flow. */
  readonly open: boolean;
  /** Turns of the handle each second. */
  readonly rate: number;
  /** Turns of wire on the generator's coil. */
  readonly loops: number;
  /** mT. */
  readonly field: number;
  /** One ring in two halves, which changes the ends over each half turn. */
  readonly split: boolean;
}
const spec = (min: number, max: number, step: number, decimals: number, coarse: number) =>
  ({ min, max, step, decimals, fine: step, coarse }) as const;
export const SPEED = spec(0.1, 1.5, 0.05, 2, 0.5);
export const TURNS = spec(100, 1000, 50, 0, 200);
export const RATE = spec(0.5, 3, 0.1, 1, 0.5);
export const LOOPS = spec(50, 300, 10, 0, 50);
export const FIELD = spec(20, 100, 5, 0, 20);

export const INITIAL: CoilState = {
  look: "push",
  speed: 0.5,
  turns: 300,
  south: false,
  open: false,
  rate: 1,
  loops: 250,
  field: 80,
  split: false,
};
export const TURN_INITIAL: CoilState = { ...INITIAL, look: "turn" };

// ---------- the coil: its own wire, so its own resistance and inductance ----------
/** Copper wire 0.3 mm thick, 0.35 mm with its varnish, at 20 °C. */
const WIRE = { copper: 0.3e-3, over: 0.35e-3, ohmMetre: 1.68e-8 };
/** The meter and its leads, Ω. */
export const METER_OHMS = 10;
const RADIUS = COIL.radius / 1000;
/** The wire's bundle, square, m. */
const bundle = (turns: number) => Math.sqrt(turns) * WIRE.over;
export const ohmsOf = (turns: number) =>
  METER_OHMS + (turns * 2 * Math.PI * RADIUS * WIRE.ohmMetre) / (Math.PI * (WIRE.copper / 2) ** 2);
export const henriesOf = (turns: number) => coilInductance(turns, RADIUS, bundle(turns));
/** How thick the wire is drawn on a coil 16 mm wide, mm. */
export const deepOf = (turns: number) => (bundle(turns) * 1000) ** 2 / COIL.wide;

// ---------- the magnet ----------
/** An ordinary ferrite bar magnet, T. */
const BAR: BarMagnet = {
  radius: MAGNET.radius / 1000,
  length: MAGNET.length / 1000,
  remanence: 0.4,
};
const STEPS = 720;
let slopes: Float64Array | undefined;
/** Wb/m at even places from one end of the magnet's way to the other, north pole first. */
const slopesOf = () =>
  (slopes ??= Float64Array.from({ length: STEPS + 1 }, (_, i) =>
    barFluxSlope(BAR, RADIUS, ((2 * i) / STEPS - 1) * (REACH / 1000)),
  ));
/** The steepest the flux through one turn changes, Wb for each metre. */
export const steepest = () => slopesOf().reduce((most, v) => Math.max(most, Math.abs(v)), 0);
const sign = (s: Pick<CoilState, "south">) => (s.south ? -1 : 1);

/** With the magnet's middle at a place, mm, and moving at so many m/s: flux through a turn, e.m.f. */
export function coilAt(s: CoilState, place: number, speed: number) {
  const z = place / 1000;
  return {
    flux: sign(s) * barFlux(BAR, RADIUS, z),
    slope: sign(s) * barFluxSlope(BAR, RADIUS, z),
    emf: speed === 0 ? 0 : -s.turns * sign(s) * barFluxSlope(BAR, RADIUS, z) * speed,
  };
}
/** The highest e.m.f. as the magnet goes through, V. */
export const peakOf = (s: Pick<CoilState, "turns" | "speed">) => s.turns * steepest() * s.speed;

interface Pass {
  readonly current: Float64Array;
  /** The highest it has been up to each step. */
  readonly top: Float64Array;
}
const passes = new Map<string, Pass>();
/** The current through one pass, north pole first: with the coil's own inductance. */
function passOf(turns: number, speed: number): Pass {
  const key = `${turns} ${speed}`;
  const known = passes.get(key);
  if (known) return known;
  const span = (2 * REACH) / 1000 / speed;
  const rises = slopesOf();
  const current = coilCurrent(
    { ohms: ohmsOf(turns), henries: henriesOf(turns) },
    (t) => -turns * rises[Math.min(STEPS, Math.round((t / span) * STEPS))]! * speed,
    span,
    STEPS,
  );
  let most = 0;
  const pass = { current, top: current.map((i) => (most = Math.max(most, Math.abs(i)))) };
  if (passes.size > 200) passes.clear();
  passes.set(key, pass);
  return pass;
}
/** The highest current, A. */
export const peakCurrent = (s: Pick<CoilState, "turns" | "speed" | "open">) =>
  s.open ? 0 : passOf(s.turns, s.speed).top[STEPS]!;

/** How long the magnet takes from end to end, ms. */
export const passTime = (s: CoilState) => (2 * REACH) / s.speed;
/** So many ms after the winder starts. */
export function pushAt(s: CoilState, ms: number) {
  const share = Math.min(1, Math.max(0, ms / passTime(s)));
  const place = (2 * share - 1) * REACH;
  const now = coilAt(s, place, s.speed);
  const pass = passOf(s.turns, s.speed);
  const at = share * STEPS;
  const i = Math.min(STEPS - 1, Math.floor(at));
  const current = s.open
    ? 0
    : sign(s) * (pass.current[i]! + (pass.current[i + 1]! - pass.current[i]!) * (at - i));
  return {
    place,
    ...now,
    current,
    top: s.open ? 0 : pass.top[Math.round(at)]!,
    push: pushOf(s, now.slope, current),
  };
}
/** The coil's push on the magnet, N: against the way it goes. */
export const pushOf = (s: CoilState, slope: number, current: number) => s.turns * current * slope;
let hardest = new Map<string, number>();
/** The hardest the coil pushes back as the magnet goes through, N. */
export function hardestPush(s: CoilState): number {
  if (s.open) return 0;
  const key = `${s.turns} ${s.speed}`;
  let most = hardest.get(key);
  if (most === undefined) {
    const { current } = passOf(s.turns, s.speed);
    most = slopesOf().reduce((m, v, i) => Math.max(m, Math.abs(s.turns * v * current[i]!)), 0);
    if (hardest.size > 200) hardest = new Map();
    hardest.set(key, most);
  }
  return most;
}

// ---------- the generator ----------
/** The coil's area, m². */
export const AREA = (LOOP.long * LOOP.wide) / 1e6;
const generator = (s: CoilState) => ({
  turns: s.loops,
  field: s.field / 1000,
  area: AREA,
  rate: s.rate,
});
/** The highest e.m.f. in a turn, V: a quarter of a turn from facing the field. */
export const generatorPeak = (s: CoilState) => generatorAt(generator(s), 1 / (4 * s.rate)).emf;
/** So many seconds after it starts to turn, facing the field. */
export function turnAt(s: CoilState, t: number) {
  const { flux, emf } = generatorAt(generator(s), t);
  return {
    angle: 2 * Math.PI * s.rate * t,
    flux,
    /** In the coil, and between the wires to the meter. */
    emf,
    out: s.split ? Math.abs(emf) : emf,
    top: t * s.rate >= 0.25 ? generatorPeak(s) : Math.abs(emf),
  };
}

// ---------- the field's lines ----------
let magnetLines: string | undefined;
/**
 * The magnet's field, its middle at 0, in mm: a line of it is where the flux through a ring round the
 * axis stays the same, and there is as much flux between one line and the next.
 */
export function linesOfMagnet(): string {
  if (magnetLines !== undefined) return magnetLines;
  const CELL = 2.5;
  const [nz, nr] = [48, 26];
  const rings = MAGNET.length / CELL;
  // The magnet as rings of current one cell apart, so each distance is worked out once.
  const each = Array.from({ length: nr + 1 }, (_, j) =>
    Array.from({ length: nz + rings + 1 }, (_, i) =>
      j === 0 ? 0 : ringMutual(BAR.radius, (j * CELL) / 1000, ((i + 0.5) * CELL) / 1000),
    ),
  );
  const flux = each.map((row) =>
    Array.from({ length: nz + 1 }, (_, i) => {
      let sum = 0;
      for (let k = 0; k < rings; k += 1) {
        const away = i - rings / 2 + k;
        sum += row[away >= 0 ? away : -away - 1]!;
      }
      return sum;
    }),
  );
  const most = Math.max(...flux.map((row) => row[0]!));
  let out = "";
  for (let n = 1; n < 9; n += 1) {
    const level = (most * (n - 0.5)) / 9;
    for (let j = 0; j < nr; j += 1)
      for (let i = 0; i < nz; i += 1) {
        const v = [flux[j]![i]!, flux[j]![i + 1]!, flux[j + 1]![i + 1]!, flux[j + 1]![i]!].map(
          (f) => f - level,
        ) as [number, number, number, number];
        const corners = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ] as const;
        const cut: (readonly [number, number])[] = [];
        for (let e = 0; e < 4; e += 1) {
          const [a, b] = [v[e]!, v[(e + 1) % 4]!];
          if (a > 0 === b > 0) continue;
          const [p, q] = [corners[e]!, corners[(e + 1) % 4]!];
          const share = a / (a - b);
          cut.push([(p[0] + (q[0] - p[0]) * share) * CELL, (p[1] + (q[1] - p[1]) * share) * CELL]);
        }
        for (let k = 0; k + 1 < cut.length; k += 2) {
          const [[x0, y0], [x1, y1]] = [cut[k]!, cut[k + 1]!];
          for (const sx of [1, -1])
            for (const sy of [1, -1])
              out += `M${(sx * x0).toFixed(1)} ${(sy * y0).toFixed(1)}L${(sx * x1).toFixed(1)} ${(sy * y1).toFixed(1)}`;
        }
      }
  }
  return (magnetLines = out);
}
/** The even field between the generator's magnets: closer lines, stronger field. */
export function linesAcross(field: number): string {
  const n = Math.round(field / 8);
  return Array.from({ length: n }, (_, i) => {
    const y = ((i + 0.5) / n - 0.5) * 60;
    return `M-28 ${y.toFixed(1)}H28`;
  }).join("");
}

// ---------- numbers as they are read ----------
export function significant(v: number, n = 3): string {
  if (v === 0 || !Number.isFinite(v)) return "0";
  const places = n - 1 - Math.floor(Math.log10(Math.abs(v)) + 1e-12);
  return v.toFixed(Math.min(6, Math.max(0, places))).replace("-", "−");
}
const signed = (v: number, places: number) => {
  const text = v.toFixed(places);
  return Number(text) === 0 ? (0).toFixed(places) : text.replace("-", "−");
};
export const volts = (v: number) => `${signed(v, 3)} V`;
export const milliamps = (i: number) => `${signed(i * 1e3, 1)} mA`;
export const millinewtons = (f: number) => `${signed(f * 1e3, 1)} mN`;
/** Flux through one turn. */
export const microwebers = (f: number) => `${signed(f * 1e6, 1)} µWb`;
