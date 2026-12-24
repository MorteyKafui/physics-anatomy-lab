/**
 * How the water looks. A wave that never stops makes every place rise and fall by the same amount for
 * ever: its height is Re φ cos ωt + Im φ sin ωt (@pa/physics `tankWaves`). So the two halves are worked
 * out once for a set-up, on a net as coarse as the waves allow, and each moment is one short sum and one
 * colour a place: under 2 ms a frame on the benchmark phone, with no WebGL to be without.
 */
import { tankWaves, waterWave, type Picture, type Rows, type Tank } from "@pa/physics";

/** The picture, in dots: one to a millimetre of the water. */
export const SEEN = { across: 360, rows: 240 } as const;
/** From the tank's middle to its sides, m. */
const HALF = { x: 0.18, y: 0.12 } as const;
/** Colours from the deepest trough to the highest crest. */
const SHADES = 1024;

/**
 * Light from above: a crest gathers it, as a lens would, and a trough spreads it. The white floor under
 * a trough is dim and blue, and under a crest a bright line. How strong is only for the eye.
 */
const STOPS = [
  [0, 0x15, 0x5b, 0x78],
  [0.28, 0x2f, 0x86, 0xa3],
  [0.5, 0x6c, 0xb7, 0xcb],
  [0.68, 0xa3, 0xd9, 0xe4],
  [0.84, 0xe2, 0xf6, 0xf8],
  [1, 0xff, 0xff, 0xff],
] as const;
let shades: Uint32Array | undefined;
function shadesOf() {
  if (shades) return shades;
  shades = new Uint32Array(SHADES);
  for (let i = 0; i < SHADES; i++) {
    const at = i / (SHADES - 1);
    const n = Math.max(
      1,
      STOPS.findIndex(([v]) => v >= at),
    );
    const [a, b] = [STOPS[n - 1]!, STOPS[n]!];
    const f = (at - a[0]) / (b[0] - a[0]);
    const [r, g, u] = [1, 2, 3].map((c) => Math.round(a[c]! + f * (b[c]! - a[c]!)));
    shades[i] = (255 << 24) | (u! << 16) | (g! << 8) | r!;
  }
  return shades;
}

/** From a coarse net to the picture's, by smooth curves through four places at a time, in each way. */
function finer(from: Float32Array, coarse: Rows): Float32Array {
  const { across, rows } = SEEN;
  const { across: n, rows: m } = coarse;
  /** For each dot: the first of the four, and their weights (Catmull and Rom). */
  const net = (count: number, start: number, half: number, most: number) => {
    const first = new Int32Array(count);
    const by = new Float32Array(4 * count);
    for (let i = 0; i < count; i++) {
      const at = (((i + 0.5) / count) * 2 * half - half - start) / coarse.apart;
      const whole = Math.min(most - 3, Math.max(1, Math.floor(at)));
      const t = at - whole;
      first[i] = whole - 1;
      by.set(
        [
          (-t * t * t + 2 * t * t - t) / 2,
          (3 * t * t * t - 5 * t * t + 2) / 2,
          (-3 * t * t * t + 4 * t * t + t) / 2,
          (t * t * t - t * t) / 2,
        ],
        4 * i,
      );
    }
    return { first, by };
  };
  const [h, v] = [net(across, coarse.x0, HALF.x, n), net(rows, coarse.y0, HALF.y, m)];
  const wide = new Float32Array(across * m);
  for (let row = 0, o = 0; row < m; row++)
    for (let i = 0; i < across; i++, o++) {
      const at = row * n + h.first[i]!;
      const b = 4 * i;
      wide[o] =
        from[at]! * h.by[b]! +
        from[at + 1]! * h.by[b + 1]! +
        from[at + 2]! * h.by[b + 2]! +
        from[at + 3]! * h.by[b + 3]!;
    }
  const out = new Float32Array(across * rows);
  for (let row = 0, o = 0; row < rows; row++) {
    const at = v.first[row]! * across;
    const [a, b, c, d] = v.by.subarray(4 * row, 4 * row + 4) as unknown as number[];
    for (let i = 0; i < across; i++, o++)
      out[o] =
        wide[at + i]! * a! +
        wide[at + across + i]! * b! +
        wide[at + 2 * across + i]! * c! +
        wide[at + 3 * across + i]! * d!;
  }
  return out;
}

const solved = new Map<string, ReturnType<typeof tankWaves>>();
/** A tank's waves, kept for the next to ask: the picture, the cork, the ruler and the graph all do. */
export function wavesOf(tank: Tank) {
  const key = JSON.stringify(tank);
  let waves = solved.get(key);
  if (!waves) {
    waves = tankWaves(tank);
    if (solved.size >= 6) solved.delete(solved.keys().next().value!);
    solved.set(key, waves);
  }
  return waves;
}

/** The two halves of a tank's waves, for every dot of the picture. */
export function pictureOf(tank: Tank): Picture {
  const waves = wavesOf(tank);
  const { thing } = tank;
  // With nothing hard in the way each place is quick to ask for. Otherwise as few as show the waves.
  const own = (2 * HALF.x) / SEEN.across;
  const apart =
    thing && thing.kind !== "shallow" ? waterWave(tank.frequency, tank.depth).length / 7 : own;
  if (apart <= own) {
    const rows = { x0: -HALF.x + own / 2, y0: -HALF.y + own / 2, apart: own, ...SEEN };
    return waves.fill(rows);
  }
  const coarse: Rows = {
    x0: -HALF.x - apart,
    y0: -HALF.y - apart,
    apart,
    across: Math.ceil((2 * HALF.x) / apart) + 4,
    rows: Math.ceil((2 * HALF.y) / apart) + 4,
  };
  const { re, im } = waves.fill(coarse);
  return { re: finer(re, coarse), im: finer(im, coarse) };
}

/** What draws a picture's moments on a canvas, `SEEN` in size. */
export function painter(canvas: HTMLCanvasElement) {
  const { across, rows } = SEEN;
  if (canvas.width !== across) [canvas.width, canvas.height] = [across, rows];
  const pen = canvas.getContext("2d", { alpha: false });
  if (!pen) return () => {};
  const image = pen.createImageData(across, rows);
  const dots = new Uint32Array(image.data.buffer);
  const colours = shadesOf();
  /** `phase` is ωt; `strength` is 1 with the motor on, and 0 for still water. */
  return ({ re, im }: Picture, phase: number, strength: number) => {
    const middle = SHADES / 2;
    // A wave as high as the bar's fills two thirds of the colours: where two meet there is more to show.
    const by = middle * 0.62 * strength;
    const [c, s] = [Math.cos(phase) * by, Math.sin(phase) * by];
    for (let row = 0, i = 0; row < rows; row++) {
      // The picture's first row is the far side, where y is greatest.
      let from = (rows - 1 - row) * across;
      for (let col = 0; col < across; col++, i++, from++) {
        const at = (re[from]! * c + im[from]! * s + middle) | 0;
        dots[i] = colours[at < 0 ? 0 : at >= SHADES ? SHADES - 1 : at]!;
      }
    }
    pen.putImageData(image, 0, 0);
  };
}
