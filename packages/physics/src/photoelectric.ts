/**
 * The photoelectric effect in a vacuum tube: light on a metal plate, and a second plate that collects
 * the electrons it sets free.
 *
 * Light of wavelength λ comes in photons of energy hc/λ. An electron needs at least the plate's work
 * function φ to get out, so it leaves with at most hc/λ − φ. The collector is a metal as well: joined by
 * a wire, two metals have a potential difference between their surfaces of the difference of their work
 * functions. So an electron leaving the plate has to climb φc − φ − V to reach the collector, with the
 * supply making the collector V higher. The fastest just fail at V = −(hc/λ − φc)/e, which does not
 * depend on the plate at all.
 *
 * How the energies are spread below the most, and how many photons in a million free an electron, depend
 * on the surface. Taken here: energies spread as E(Eₘ − E), and a yield that grows as (Eₘ ÷ hc/λ)², after
 * Fowler. Energies in eV, wavelengths in nm, power in W, current in A.
 * Cross-checked against validation/pa_validation/photoelectric.py.
 */
/** hc in eV nm, and e in C. */
export const HC = 1239.841984;
const CHARGE = 1.602176634e-19;
/** Of photons with energy far above φ, the share that free an electron that gets out. */
const YIELD = 2e-3;

export interface PhotoTube {
  /** nm. */
  readonly wavelength: number;
  /** W of light on the plate. */
  readonly power: number;
  /** Work functions of the plate and of the collector, eV. */
  readonly plate: number;
  readonly collector: number;
}
export const photonEnergy = (wavelength: number): number => HC / wavelength;
/** The most an electron can leave with, eV; 0 where none leaves. */
export const fastest = (t: Pick<PhotoTube, "wavelength" | "plate">): number =>
  Math.max(0, photonEnergy(t.wavelength) - t.plate);
/** The longest wavelength that frees an electron, nm. */
export const threshold = (plate: number): number => HC / plate;

/** Electrons freed each second. */
export function freed(t: PhotoTube): number {
  const photon = photonEnergy(t.wavelength);
  const most = fastest(t);
  return (t.power / (photon * CHARGE)) * YIELD * (most / photon) ** 2;
}
/** The share of them that can climb so many eV. */
export function shareOver(most: number, climb: number): number {
  if (climb <= 0) return 1;
  if (climb >= most) return 0;
  const u = climb / most;
  return 1 - 3 * u * u + 2 * u ** 3;
}
/** What an electron has to climb to the collector, eV, with the collector `volts` higher. */
export const climbOf = (t: Pick<PhotoTube, "plate" | "collector">, volts: number): number =>
  t.collector - t.plate - volts;
export const photocurrent = (t: PhotoTube, volts: number): number =>
  t.power <= 0 || fastest(t) === 0
    ? 0
    : CHARGE * freed(t) * shareOver(fastest(t), climbOf(t, volts));
/** The voltage at which the current just stops, V: less than 0 where the collector has to push back. */
export const stoppingVoltage = (t: Pick<PhotoTube, "wavelength" | "collector">): number =>
  t.collector - photonEnergy(t.wavelength);

/**
 * An electron's flight straight across, with the far side at 1: how long it is in the air, and whether
 * it arrives or turns back. Times are in the crossing times of an electron of half an electronvolt.
 */
export function flightOf(energy: number, climb: number) {
  const speed = Math.sqrt(2 * energy);
  const arrives = energy >= climb;
  // 1 = vt − (climb)t²/2 to the far side, or back to 0 at t = 2v ÷ climb.
  const time = !arrives
    ? (2 * speed) / climb
    : 2 / (speed + Math.sqrt(Math.max(0, speed * speed - 2 * climb)));
  return { arrives, time, at: (t: number) => speed * t - (climb * t * t) / 2 };
}
/** The energy that so large a share of the electrons have less than, by the same spread. */
export function energyAt(most: number, share: number): number {
  let [low, high] = [0, 1];
  for (let i = 0; i < 40; i += 1) {
    const u = (low + high) / 2;
    if (3 * u * u - 2 * u ** 3 < share) low = u;
    else high = u;
  }
  return most * ((low + high) / 2);
}
