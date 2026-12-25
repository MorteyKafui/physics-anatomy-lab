/**
 * The electron beam's numbers, all from @pa/physics (AGENTS.md rule 1): how fast the gun sends the
 * electrons, and the way they go between the plates and the coils. Kept apart from React so it is
 * tested on its own. The screen works in kilovolts, amperes, millimetres and millitesla.
 */
import { SCREEN } from "@pa/apparatus/electron-beam";
import {
  beamPath,
  beamRadius,
  beamSpeed,
  ELECTRON,
  helmholtzField,
  type BeamPath,
} from "@pa/physics";

export interface BeamState {
  /** kV of the gun. */
  readonly gun: number;
  /** kV between the plates, more than 0 with the upper one positive. */
  readonly plates: number;
  /** A in the coils. */
  readonly current: number;
}
const spec = (min: number, max: number, step: number, decimals: number, coarse: number) =>
  ({ min, max, step, decimals, fine: step, coarse }) as const;
export const GUN = spec(0.5, 5, 0.1, 1, 1);
export const PLATES = spec(-2, 2, 0.05, 2, 0.5);
export const CURRENT = spec(-0.4, 0.4, 0.01, 2, 0.1);
export const INITIAL: BeamState = { gun: 2, plates: 0.6, current: 0 };

/** Between the plates, m, and the coils: turns on each, and their radius, m. */
const APART = 0.054;
const TURNS = 320;
const RADIUS = 0.068;
export const { charge: CHARGE, mass: MASS } = ELECTRON;

/** V/m, up. */
export const electricOf = (s: BeamState) => (s.plates * 1e3) / APART;
/** T, across the tube: more than 0 bends the beam down. */
export const magneticOf = (s: BeamState) => helmholtzField(TURNS, RADIUS, s.current);
/** m/s. */
export const speedOf = (s: BeamState) => beamSpeed(s.gun * 1e3);
/** N on each electron: up, and down. */
export const pushesOf = (s: BeamState) => ({
  electric: CHARGE * electricOf(s),
  magnetic: CHARGE * speedOf(s) * magneticOf(s),
});
/** m; Infinity with no current. */
export const radiusOf = (s: BeamState) =>
  s.current === 0 ? Infinity : beamRadius(s.gun * 1e3, magneticOf(s));

const paths = new Map<string, BeamPath>();
/** Its way across the screen, mm. */
export function pathOf(s: BeamState): BeamPath {
  const key = `${s.gun} ${s.plates} ${s.current}`;
  let path = paths.get(key);
  if (!path) {
    const p = beamPath(
      {
        volts: s.gun * 1e3,
        electric: electricOf(s),
        magnetic: magneticOf(s),
        long: SCREEN.long / 1e3,
        half: SCREEN.half / 1e3,
      },
      80,
    );
    path = { stopped: p.stopped, points: p.points.map(([x, y]) => [x * 1e3, y * 1e3] as const) };
    if (paths.size > 600) paths.clear();
    paths.set(key, path);
  }
  return path;
}
/** How far up it is where it leaves the screen, or where it met a plate; mm. */
export const riseOf = (s: BeamState) => pathOf(s).points.at(-1)![1];
/** As straight as the eye can tell on the screen, mm. */
const STRAIGHT = 0.8;
export type Is = "straight" | "balanced" | "up" | "down" | "stopped";
export const isOf = (s: BeamState): Is => {
  const path = pathOf(s);
  if (path.stopped) return "stopped";
  const rise = riseOf(s);
  if (Math.abs(rise) < STRAIGHT) return s.plates !== 0 && s.current !== 0 ? "balanced" : "straight";
  return rise > 0 ? "up" : "down";
};
/** The volts across the plates that would undo the coils' push, kV. */
export const balanceOf = (s: BeamState) => (speedOf(s) * magneticOf(s) * APART) / 1e3;
/** The speed that goes straight through, E ÷ B, m/s; NaN without both fields. */
export const straightSpeed = (s: BeamState) =>
  s.current === 0 || s.plates === 0 ? Number.NaN : electricOf(s) / magneticOf(s);

// ---------- the dials ----------
const SPECS = { gun: GUN, plates: PLATES, current: CURRENT } as const;
export const dialOf = (s: BeamState, id: keyof typeof SPECS) =>
  (s[id] - SPECS[id].min) / (SPECS[id].max - SPECS[id].min);
export const fromDial = (id: keyof typeof SPECS, dial: number) =>
  SPECS[id].min + dial * (SPECS[id].max - SPECS[id].min);

// ---------- numbers as they are read ----------
const sign = (text: string) => text.replace("-", "−");
const none = (v: number, places: number) => (Math.abs(v) < 0.5 * 10 ** -places ? 0 : v);
export const kilovolts = (v: number, places = 2) => `${sign(none(v, places).toFixed(places))} kV`;
export const amps = (i: number) => `${sign(none(i, 2).toFixed(2))} A`;
export const millimetres = (y: number) => `${sign(none(y, 1).toFixed(1))} mm`;
export const millitesla = (b: number) => `${sign(none(b * 1e3, 2).toFixed(2))} mT`;
/** In 10⁷ m/s. */
export const tenMillions = (v: number) => (v / 1e7).toFixed(2);
export const speedText = (v: number) => `${sign(tenMillions(v))} × 10⁷ m/s`;
