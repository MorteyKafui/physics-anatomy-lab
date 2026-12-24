/**
 * How the light looks: a wavelength's colour, and a strip of the screen as a picture. The brightness
 * is @pa/physics's; only its colour on a computer's screen is worked out here.
 */
import { brightnessAt, gratingBrightness, gratingSpots, type Slits } from "@pa/physics";

/** The laser's beam, m from its middle to where it is down to 1/e²: 3 mm across. */
export const BEAM = 1.5e-3;
/** How much of a grating's spacing lets light through: a third. */
export const GAP_SHARE = 1 / 3;

export interface Light {
  /** m, in a vacuum, as the laser's label gives it. */
  readonly wavelength: number;
  /** How many slits, and how far apart their middles are, m. */
  readonly count: number;
  readonly spacing: number;
  /** How wide each is, m. */
  readonly width: number;
  /** A grating in place of the slits, its lines `spacing` apart, with its wide screen. */
  readonly grating?: boolean;
  /** Its colour is not told, because it is being worked out: it is drawn grey. */
  readonly veiled?: boolean;
  /** Slits to screen, m. */
  readonly distance: number;
  readonly on: boolean;
}

export const slitsOf = (l: Light): Slits => ({
  count: l.count,
  width: l.width,
  spacing: l.spacing,
  wavelength: l.wavelength,
});

/** A grating's spots, kept until its set-up changes: a picture asks for them at every point. */
let spots: { readonly key: string; readonly list: ReturnType<typeof gratingSpots> } | undefined;
function spotted(l: Light) {
  const bench = { ...l, gap: l.width, beam: BEAM };
  const key = `${l.wavelength} ${l.spacing} ${l.width} ${l.distance}`;
  if (spots?.key !== key) spots = { key, list: gratingSpots(bench) };
  return { bench, list: spots.list };
}
function inSpots(l: Light, y: number) {
  const { bench, list } = spotted(l);
  return gratingBrightness(bench, y, list);
}

/** Brightness at y (m) from the middle, 0 to 1; nothing with the laser off. */
export const brightness = (l: Light, y: number) =>
  !l.on ? 0 : l.grating ? inSpots(l, y) : brightnessAt(slitsOf(l), y, l.distance);

/** A lobe with its own width on each side of its peak. */
const lobe = (x: number, peak: number, below: number, above: number) =>
  Math.exp(-0.5 * ((x - peak) / (x < peak ? below : above)) ** 2);

/**
 * The colour of one wavelength, as shares of the screen's red, green and blue light, the largest 1.
 * The eye's response is the fit to the CIE 1931 observer by Wyman, Sloan and Shirley (Journal of
 * Computer Graphics Techniques 2, 2, 2013); then to sRGB's primaries. A pure colour lies outside
 * what a screen can show, so the nearest is taken.
 */
export function colourOf(wavelength: number): readonly [number, number, number] {
  const nm = wavelength * 1e9;
  const x =
    1.056 * lobe(nm, 599.8, 37.9, 31) +
    0.362 * lobe(nm, 442, 16, 26.7) -
    0.065 * lobe(nm, 501.1, 20.4, 26.2);
  const y = 0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1);
  const z = 1.217 * lobe(nm, 437, 11.8, 36) + 0.681 * lobe(nm, 459, 26, 13.8);
  const rgb = [
    3.2406 * x - 1.5372 * y - 0.4986 * z,
    -0.9689 * x + 1.8758 * y + 0.0415 * z,
    0.0557 * x - 0.204 * y + 1.057 * z,
  ].map((v) => Math.max(0, v));
  const most = Math.max(...rgb, 1e-9);
  return [rgb[0]! / most, rgb[1]! / most, rgb[2]! / most];
}

/** Linear light to the value a screen is given (sRGB). */
const encode = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** The colour at a brightness from 0 to 1, for CSS. */
export function inkOf(wavelength: number, level = 1) {
  const [r, g, b] = colourOf(wavelength).map((v) => Math.round(255 * encode(v * level)));
  return `rgb(${r} ${g} ${b})`;
}

const GREY = [0.62, 0.62, 0.62] as const;
const coloursOf = (l: Light) =>
  (l.veiled ? GREY : colourOf(l.wavelength)).map((v) => Math.round(255 * encode(v)));

/** This light's colour, for CSS. */
export const lightInk = (l: Light) => `rgb(${coloursOf(l).join(" ")})`;

const pictures = new Map<string, string>();

/**
 * The screen from −half to +half (m) as a picture one pixel high, `pixels` wide: the light alone,
 * see-through where it is dark, so it can lie on a white card or a black one.
 */
export function strip(l: Light, half: number, pixels: number): string {
  if (!l.on) return "";
  const key = JSON.stringify([l, half, pixels]);
  const kept = pictures.get(key);
  if (kept !== undefined) return kept;
  const canvas = document.createElement("canvas");
  canvas.width = pixels;
  canvas.height = 1;
  const c = canvas.getContext("2d");
  if (!c) return "";
  const image = c.createImageData(pixels, 1);
  const [r, g, b] = coloursOf(l);
  for (let i = 0; i < pixels; i++) {
    const y = ((i + 0.5) / pixels - 0.5) * 2 * half;
    image.data.set([r!, g!, b!, Math.round(255 * encode(brightness(l, y)))], i * 4);
  }
  c.putImageData(image, 0, 0);
  const picture = canvas.toDataURL("image/png");
  // The bench's and the magnified one, of this set-up and the one before: moving the meter paints none.
  if (pictures.size >= 4) pictures.delete(pictures.keys().next().value!);
  pictures.set(key, picture);
  return picture;
}
