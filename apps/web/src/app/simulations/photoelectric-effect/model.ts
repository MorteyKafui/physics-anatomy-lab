/**
 * The photoelectric effect's numbers, all from @pa/physics (AGENTS.md rule 1): a photon's energy, what
 * an electron has left once it is out, and the current that reaches the collector. Kept apart from
 * React so it is tested on its own. The screen works in nanometres, milliwatts, volts and nanoamperes.
 */
import { PLATES, SEEN, type Flier, type Metal } from "@pa/apparatus/photoelectric-effect";
import {
  climbOf,
  energyAt,
  fastest,
  flightOf,
  freed,
  photocurrent,
  photonEnergy,
  stoppingVoltage,
  threshold,
  type PhotoTube,
} from "@pa/physics";

export { PLATES, SEEN, type Metal };
export interface PhotoState {
  /** nm. */
  readonly wavelength: number;
  /** mW of light on the plate. */
  readonly power: number;
  /** How much higher the collector is than the plate, V. */
  readonly volts: number;
  readonly plate: Metal;
  /** What the collector is made of, or the same as the plate. */
  readonly collector: "same" | "copper";
  /** The work function of the unmarked metal, eV. */
  readonly secret: number;
}
const spec = (min: number, max: number, step: number, decimals: number, coarse: number) =>
  ({ min, max, step, decimals, fine: step, coarse }) as const;
export const WAVELENGTH = spec(180, 700, 1, 0, 20);
export const POWER = spec(0, 10, 0.5, 1, 2);
export const VOLTS = spec(-5, 5, 0.05, 2, 0.5);

export const INITIAL: PhotoState = {
  wavelength: 620,
  power: 5,
  volts: 0,
  plate: "sodium",
  collector: "same",
  secret: 0,
};
/** Work functions of clean metals, eV. */
export const WORK: Readonly<Record<Exclude<Metal, "unmarked">, number>> = {
  potassium: 2.29,
  sodium: 2.36,
  calcium: 2.87,
  zinc: 4.33,
  copper: 4.65,
  platinum: 5.65,
};
export const workOf = (s: PhotoState) => (s.plate === "unmarked" ? s.secret : WORK[s.plate]);
export const collectorOf = (s: PhotoState): Metal => (s.collector === "same" ? s.plate : "copper");
const collectorWork = (s: PhotoState) => (s.collector === "same" ? workOf(s) : WORK.copper);
const tubeOf = (s: PhotoState): PhotoTube => ({
  wavelength: s.wavelength,
  power: s.power / 1000,
  plate: workOf(s),
  collector: collectorWork(s),
});

export const photonOf = (s: PhotoState) => photonEnergy(s.wavelength);
/** The most an electron has left once it is out, eV: hf − φ. */
export const leftOf = (s: PhotoState) => fastest(tubeOf(s));
export const frees = (s: PhotoState) => leftOf(s) > 0;
export const thresholdOf = (s: PhotoState) => threshold(workOf(s));
/** nA. */
export const currentOf = (s: PhotoState) => photocurrent(tubeOf(s), s.volts) * 1e9;
/** The stopping voltage as it is quoted, more than 0 when the collector has to push back; V. */
export const stopsAt = (s: PhotoState) => -stoppingVoltage(tubeOf(s));
/** By eVₛ = hf − φ, with the plate's φ. */
export const formulaStops = (s: PhotoState) => photonOf(s) - workOf(s);
/** Frequency in 10¹⁴ Hz: E = hf with E in eV. */
const PLANCK_EV = 0.4135667696;
export const frequencyOf = (wavelength: number) => photonEnergy(wavelength) / PLANCK_EV;
export const wavelengthOf = (frequency: number) => 1239.841984 / (frequency * PLANCK_EV);
export const PLANCK = PLANCK_EV;

/** Shown as nothing on the meter, to its own tenth of a nanoampere. */
export const reads0 = (s: PhotoState) => currentOf(s) < 0.05;

// ---------- what is drawn moving ----------
const FREED_MOST = freed({ wavelength: WAVELENGTH.min, power: 0.01, plate: 2.29, collector: 2.29 });
/** Seconds on the screen for the time physics counts in. */
const SLOW = 1.1;
/** Photons drawn arriving: as many as there are, for the brightest and reddest 14. */
export const photonsOf = (s: PhotoState) =>
  s.power === 0
    ? 0
    : Math.max(1, Math.round((14 * s.power * s.wavelength) / (POWER.max * WAVELENGTH.max)));
/** Electrons with the energies they have, each flown across as the physics has it. */
export function fliersOf(s: PhotoState): Flier[] {
  const tube = tubeOf(s);
  const many = freed(tube);
  if (!(many > 0)) return [];
  const n = Math.max(2, Math.round(18 * Math.sqrt(many / FREED_MOST)));
  const climb = climbOf(tube, s.volts);
  // Energies in an order that looks like none: a stride that visits each once.
  const stride = n % 5 === 0 ? 7 : 5;
  return Array.from({ length: n }, (_, i) => {
    const energy = energyAt(fastest(tube), (((i * stride) % n) + 0.5) / n);
    const flight = flightOf(Math.max(energy, 0.01), climb);
    return {
      time: Math.min(9, flight.time * SLOW),
      wait: 0.35,
      at: (t: number) => Math.max(0, Math.min(1, flight.at(t / SLOW))),
      arrives: flight.arrives,
    };
  });
}

// ---------- the dial ----------
export const dialOf = (volts: number) => (volts - VOLTS.min) / (VOLTS.max - VOLTS.min);
export const voltsOf = (dial: number) => VOLTS.min + dial * (VOLTS.max - VOLTS.min);

// ---------- numbers as they are read ----------
const sign = (text: string) => text.replace("-", "−");
export const volts = (v: number) => `${sign((Math.abs(v) < 0.005 ? 0 : v).toFixed(2))} V`;
export const electronvolts = (v: number) => `${sign(v.toFixed(2))} eV`;
export const nanoamps = (i: number) => `${i.toFixed(1)} nA`;
export type Light = "ultraviolet" | "violet" | "blue" | "green" | "yellow" | "orange" | "red";
export const lightOf = (nm: number): Light =>
  nm < SEEN[0]
    ? "ultraviolet"
    : nm < 440
      ? "violet"
      : nm < 500
        ? "blue"
        : nm < 565
          ? "green"
          : nm < 590
            ? "yellow"
            : nm < 610
              ? "orange"
              : "red";
export type Is = "dark" | "none" | "all" | "some" | "stopped";
export const isOf = (s: PhotoState): Is => {
  if (s.power === 0) return "dark";
  if (!frees(s)) return "none";
  const share = currentOf(s) / currentOf({ ...s, volts: 20 });
  return share >= 1 - 1e-9 ? "all" : reads0(s) ? "stopped" : "some";
};
