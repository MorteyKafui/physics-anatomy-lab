/**
 * A beam of electrons in a vacuum tube: speeded up by a gun, then bent by an electric field between two
 * plates and by a magnetic field across it.
 *
 * A gun of V volts gives each electron eV of energy, so by ½mv² = eV its speed is √(2eV/m). That is
 * not right for very fast ones: by relativity the momentum p comes from (pc)² = (eV)² + 2 eV mc², and
 * v = pc²/(eV + mc²), which never reaches c.
 *
 * In the fields dp/dt = −e(E + v × B). The path is stepped along, relativity and all. x is the way the
 * gun points and y is up; E > 0 pushes the beam up and B > 0 bends it down. Both fields are even inside
 * and nothing outside. SI units. Cross-checked against validation/pa_validation/electron_beam.py.
 */
export const ELECTRON = { charge: 1.602176634e-19, mass: 9.1093837139e-31 } as const;
const C = 299792458;
const { charge: Q, mass: M } = ELECTRON;

/** By ½mv² = eV, and really; m/s. */
export const simpleSpeed = (volts: number): number => Math.sqrt((2 * Q * volts) / M);
export function beamSpeed(volts: number): number {
  const [energy, rest] = [Q * volts, M * C * C];
  return (C * Math.sqrt(energy * (energy + 2 * rest))) / (energy + rest);
}
/** kg m/s. */
export const beamMomentum = (volts: number): number => {
  const energy = Q * volts;
  return Math.sqrt(energy * energy + 2 * energy * M * C * C) / C;
};
/** The radius of the circle it goes round in a magnetic field alone, m. */
export const beamRadius = (volts: number, field: number): number =>
  beamMomentum(volts) / (Q * Math.abs(field));
/** The field in the middle of two Helmholtz coils, T: N turns each, a radius apart. */
export const helmholtzField = (turns: number, radius: number, current: number): number =>
  ((4 / 5) ** 1.5 * 1.25663706127e-6 * turns * current) / radius;

export interface BeamSetup {
  /** V of the gun. */
  readonly volts: number;
  /** V/m, more than 0 to push the beam up; T, more than 0 to bend it down. */
  readonly electric: number;
  readonly magnetic: number;
  /** How far the fields go, and how far up and down the plates are from the middle, m. */
  readonly long: number;
  readonly half: number;
}
export interface BeamPath {
  /** Places along it, m, from where it leaves the gun. */
  readonly points: readonly (readonly [x: number, y: number])[];
  /** It ran into a plate before the end, or was turned right back. */
  readonly stopped: boolean;
}
/** The way the beam goes, in `steps` even steps of time over what it would take to cross. */
export function beamPath(s: BeamSetup, steps = 240): BeamPath {
  // Momentum in units of mc, lengths in units of c times the step's own time.
  const start = beamMomentum(s.volts) / (M * C);
  const dt = s.long / beamSpeed(s.volts) / steps;
  const [e, b] = [(Q * s.electric * dt) / (M * C), (Q * s.magnetic * dt) / M];
  const rate = ([, , px, py]: readonly number[]) => {
    const g = Math.sqrt(1 + px! * px! + py! * py!);
    const [vx, vy] = [px! / g, py! / g];
    return [C * dt * vx, C * dt * vy, b * vy, e - b * vx];
  };
  let y = [0, 0, start, 0];
  const points: [number, number][] = [[0, 0]];
  for (let i = 0; i < steps * 6; i += 1) {
    const k1 = rate(y);
    const k2 = rate(y.map((v, j) => v + k1[j]! / 2));
    const k3 = rate(y.map((v, j) => v + k2[j]! / 2));
    const k4 = rate(y.map((v, j) => v + k3[j]!));
    const next = y.map((v, j) => v + (k1[j]! + 2 * k2[j]! + 2 * k3[j]! + k4[j]!) / 6);
    // Cut at the end of the fields, at a plate, or where it comes back to the gun.
    const cuts = [
      next[0]! > s.long ? (s.long - y[0]!) / (next[0]! - y[0]!) : 2,
      Math.abs(next[1]!) > s.half ? (Math.sign(next[1]!) * s.half - y[1]!) / (next[1]! - y[1]!) : 2,
      next[0]! < 0 ? y[0]! / (y[0]! - next[0]!) : 2,
    ];
    const cut = Math.min(...cuts);
    if (cut <= 1) {
      points.push([y[0]! + cut * (next[0]! - y[0]!), y[1]! + cut * (next[1]! - y[1]!)]);
      return { points, stopped: cut !== cuts[0] };
    }
    points.push([next[0]!, next[1]!]);
    y = next;
  }
  return { points, stopped: true };
}
