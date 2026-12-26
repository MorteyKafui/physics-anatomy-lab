/**
 * Light from hydrogen's numbers, all from @pa/physics (AGENTS.md rule 1): the levels, the light of each
 * jump, and where a grating sends it. Kept apart from React so it is tested on its own. The screen
 * works in nanometres, degrees and electronvolts.
 */
import type { Ray } from "@pa/apparatus/light-from-hydrogen";
import { DEUTERON, gratingAngle, HC, hydrogenLevel, hydrogenLine, PROTON } from "@pa/physics";

export interface HydrogenState {
  /** Where the telescope is, degrees from straight on. */
  readonly angle: number;
  /** Lines of the grating in a millimetre. */
  readonly lines: number;
  /** Heavy hydrogen: a nucleus with a neutron as well. */
  readonly heavy: boolean;
  /** The jump that is looked at, from a level down to a lower one. */
  readonly from: number;
  readonly to: number;
}
export const ANGLE = { min: 0, max: 60, step: 0.05, decimals: 2, fine: 0.05, coarse: 1 } as const;
export const HIGHEST = 7;
export const FROM = { min: 2, max: HIGHEST, step: 1, decimals: 0, fine: 1, coarse: 1 } as const;
export const TO = { min: 1, max: HIGHEST - 2, step: 1, decimals: 0, fine: 1, coarse: 1 } as const;
export const GRATINGS = [300, 600] as const;
export const INITIAL: HydrogenState = { angle: 10, lines: 600, heavy: false, from: 5, to: 3 };

/** What the eye can see, nm. */
export const SEEN = [380, 750] as const;
/** How bright the lines to be seen look beside the red one: about what a school lamp gives. */
const BRIGHT: Readonly<Record<number, number>> = { 3: 1, 4: 0.45, 5: 0.22, 6: 0.12, 7: 0.06 };
const ORDERS = [1, 2, 3] as const;
/** The cross-wire is on a line when it is within this, degrees. */
export const ON = 0.06;

export const nucleusOf = (s: Pick<HydrogenState, "heavy">) => (s.heavy ? DEUTERON : PROTON);
/** eV. */
export const levelOf = (s: Pick<HydrogenState, "heavy">, n: number) =>
  hydrogenLevel(n, nucleusOf(s));
/** nm. */
export const lineOf = (s: Pick<HydrogenState, "heavy">, from: number, to: number) =>
  hydrogenLine(from, to, nucleusOf(s)) * 1e9;
/** nm: the end that the lines to one level crowd toward. */
export const shortestOf = (s: HydrogenState) => HC / -levelOf(s, s.to);
export const wavelengthOf = (s: HydrogenState) => lineOf(s, s.from, s.to);
/** eV that the electron loses, and the photon takes. */
export const energyOf = (s: HydrogenState) => HC / wavelengthOf(s);
/** Degrees; NaN where the grating sends none. */
export const angleOf = (wavelength: number, lines: number, order = 1) =>
  (gratingAngle(wavelength * 1e-9, lines * 1e3, order) * 180) / Math.PI;
export type Kind = "ultraviolet" | "seen" | "infrared";
export const kindOf = (nm: number): Kind =>
  nm < SEEN[0] ? "ultraviolet" : nm > SEEN[1] ? "infrared" : "seen";
export type Colour = "violet" | "blue" | "green" | "red";
export const colourName = (nm: number): Colour =>
  nm < 440 ? "violet" : nm < 480 ? "blue" : nm < 560 ? "green" : "red";

export interface Line extends Ray {
  readonly from: number;
  readonly order: number;
}
/** Every line there is to be seen, wherever the grating sends it. */
export const raysOf = (s: Pick<HydrogenState, "heavy" | "lines">): Line[] =>
  ORDERS.flatMap((order) =>
    [3, 4, 5, 6, 7].flatMap((from) => {
      const wavelength = lineOf(s, from, 2);
      const angle = angleOf(wavelength, s.lines, order);
      return angle < 75
        ? [
            {
              id: `${from}-${order}`,
              from,
              order,
              wavelength,
              angle,
              bright: BRIGHT[from]! / order,
            },
          ]
        : [];
    }),
  );
/** The line on the cross-wire, if there is one. */
export const onWire = (s: HydrogenState): Line | undefined =>
  raysOf(s)
    .filter((r) => Math.abs(r.angle - s.angle) <= ON)
    .sort((a, b) => Math.abs(a.angle - s.angle) - Math.abs(b.angle - s.angle))[0];
/** The wavelength that a first-order line here would have, d sin θ, nm. */
export const measured = (s: HydrogenState) => (Math.sin((s.angle * Math.PI) / 180) * 1e6) / s.lines;

/** How bright it is at an angle, %: each line as wide as the slit makes it. */
const WIDE = 0.12;
export const brightAt = (s: Pick<HydrogenState, "heavy" | "lines">, angle: number) =>
  100 *
  Math.min(
    1,
    raysOf(s).reduce(
      (sum, r) => sum + r.bright * Math.max(0, 1 - Math.abs(r.angle - angle) / WIDE),
      0,
    ),
  );
/** Where the curve of brightness has its corners, degrees. */
export const corners = (s: Pick<HydrogenState, "heavy" | "lines">) =>
  [ANGLE.min, ANGLE.max, ...raysOf(s).flatMap((r) => [r.angle - WIDE, r.angle, r.angle + WIDE])]
    .filter((a) => a >= ANGLE.min && a <= ANGLE.max)
    .sort((a, b) => a - b);

/** 1/λ in millions to the metre, for the straight-line graph. */
export const perMetre = (nm: number) => 1e3 / nm;

/** A jump is always down: whichever end is moved, the other gives way. */
export const jumpFrom = (s: HydrogenState, from: number): HydrogenState => ({
  ...s,
  from,
  to: Math.min(s.to, from - 1),
});
export const jumpTo = (s: HydrogenState, to: number): HydrogenState => ({
  ...s,
  to,
  from: Math.max(s.from, to + 1),
});

// ---------- numbers as they are read ----------
export const degrees = (a: number) => `${a.toFixed(2)}°`;
export const nanometres = (nm: number) => `${nm.toFixed(nm < 1000 ? 2 : 1)} nm`;
export const electronvolts = (e: number) => `${e.toFixed(3).replace("-", "−")} eV`;
