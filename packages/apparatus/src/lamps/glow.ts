/** How a hot filament looks: its colour by its temperature, and how bright an eye finds it. */

/** Planck's second constant, µm K. */
const C2 = 14388;
/** Red, green and blue light, µm. */
const [R, G, B] = [0.61, 0.55, 0.465];
/** A colour's strength beside red at T, against the same at daylight's 6500 K. */
const beside = (um: number, T: number) =>
  Math.exp(-C2 * (1 / um - 1 / R) * (1 / T - 1 / 6500)) ** (1 / 2.2);

export function glowColour(kelvin: number): string {
  const T = Math.max(700, kelvin);
  const of = (um: number) => Math.round(255 * Math.min(1, beside(um, T)));
  return `rgb(255 ${of(G)} ${of(B)})`;
}

/** An eye finds a lamp eight times as strong about twice as bright. */
export const seen = (light: number) => Math.min(1.1, Math.cbrt(Math.max(0, light)));
