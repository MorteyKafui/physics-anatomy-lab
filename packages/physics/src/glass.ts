/**
 * Light meeting glass: Snell's law, total internal reflection, how much is reflected, and how the
 * refractive index changes with colour. Lengths in mm, angles in degrees from the normal, wavelengths
 * in nm. The air's own index is taken as 1. With something else round the glass, such as water, only the
 * ratio of the two indices matters: it stands wherever "index" does here.
 *
 * Cross-checked against validation/pa_validation/glass.py, which finds the paths by Fermat's
 * principle, with no Snell's law in it.
 */

/** Sellmeier's formula, n² − 1 = Σ B λ² ⁄ (λ² − C), with λ in µm: refractiveindex.info (CC0). */
const SELLMEIER = {
  /** Schott N-BK7, the ordinary glass of school blocks and prisms. */
  crown: [
    [1.03961212, 0.00600069867],
    [0.231792344, 0.0200179144],
    [1.01046945, 103.560653],
  ],
  /** Schott N-SF11, a dense flint glass, made for prisms that spread colours widely. */
  flint: [
    [1.73759695, 0.013188707],
    [0.313747346, 0.0623068142],
    [1.89878101, 155.23629],
  ],
  /** Acrylic (Perspex): M. Szczurowski, 2013. */
  acrylic: [
    [0.99654, 0.00787],
    [0.18964, 0.02191],
    [0.00411, 3.85727],
  ],
  /** Water at 20 °C: M. Daimon and A. Masumura, Applied Optics 46, 3811 (2007). */
  water: [
    [0.5684027565, 0.005101829712],
    [0.1726177391, 0.01821153936],
    [0.02086189578, 0.02620722293],
    [0.1130748688, 10.69792721],
  ],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;

export type Clear = keyof typeof SELLMEIER;

export function refractiveIndex(material: Clear, nm: number): number {
  if (!(nm >= 405 && nm <= 1000)) throw new RangeError(`no index is held for ${nm} nm`);
  const square = (nm / 1000) ** 2;
  return Math.sqrt(
    SELLMEIER[material].reduce((sum, [b, c]) => sum + (b * square) / (square - c), 1),
  );
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;

/** Snell's law, n₁ sin i = n₂ sin r: the angle it goes on at, or undefined where none gets through. */
export function refractedAngle(angle: number, from: number, to: number): number | undefined {
  const s = (from * Math.sin(rad(angle))) / to;
  return Math.abs(s) > 1 ? undefined : deg(Math.asin(s));
}

/** The angle inside past which all the light is reflected: sin c = 1 ⁄ n. */
export const criticalAngle = (index: number) => deg(Math.asin(1 / index));

/** The share of ordinary, unpolarised light reflected at a surface (Fresnel). */
export function reflectedShare(angle: number, from: number, to: number): number {
  const out = refractedAngle(angle, from, to);
  if (out === undefined) return 1;
  const [i, r] = [Math.cos(rad(angle)), Math.cos(rad(out))];
  const across = (from * i - to * r) / (from * i + to * r);
  const along = (to * i - from * r) / (to * i + from * r);
  return (across ** 2 + along ** 2) / 2;
}

/** How far a ray is moved sideways by a block with parallel faces. */
export function blockShift(index: number, thickness: number, angle: number): number {
  const inside = refractedAngle(angle, 1, index)!;
  return (thickness * Math.sin(rad(angle - inside))) / Math.cos(rad(inside));
}

/** How far a prism turns a ray, or undefined where it is trapped at the second face. */
export function prismDeviation(index: number, apex: number, angle: number): number | undefined {
  const inside = apex - refractedAngle(angle, 1, index)!;
  const out = refractedAngle(inside, index, 1);
  return out === undefined ? undefined : angle + out - apex;
}

/**
 * How deep a mark `real` behind a flat face looks, seen from outside at an angle: where the ray, carried
 * straight back, crosses the line from the mark to the face. Straight on it is real ÷ n.
 */
export function apparentDepth(index: number, real: number, angle: number): number {
  if (!(real > 0)) throw new RangeError(`the depth must be positive, got ${real}`);
  // At 0° the two tangents are nothing over nothing; their ratio is n.
  if (Math.abs(angle) < 1e-6) return real / index;
  return (real * Math.tan(rad(refractedAngle(angle, 1, index)!))) / Math.tan(rad(angle));
}

/** The least a prism can turn a ray, D = 2 sin⁻¹(n sin(A ⁄ 2)) − A, and the angle that does it. */
export function leastDeviation(index: number, apex: number): { angle: number; deviation: number } {
  const angle = deg(Math.asin(index * Math.sin(rad(apex / 2))));
  return { angle, deviation: 2 * angle - apex };
}

export type Spot = readonly [x: number, y: number];
/** A block of clear stuff seen from above: straight faces, or half a round about (0, 0), y ≥ 0. */
export type Outline = { readonly corners: readonly Spot[] } | { readonly radius: number };

export interface Beam {
  readonly from: Spot;
  /** Where it meets the next face, or undefined for one that leaves for good. */
  readonly to: Spot | undefined;
  readonly along: Spot;
  /** Its share of the light that arrived. */
  readonly power: number;
  readonly inside: boolean;
  /** How many times it has been reflected on its way. */
  readonly turns: number;
  /** What it did at each face so far, "t" for through and "r" for reflected: the same for each colour. */
  readonly route: string;
}

/** Where a ray inside a shape meets it next, and the outward normal there. */
function meet(shape: Outline, [x, y]: Spot, [u, v]: Spot): { at: Spot; normal: Spot } | undefined {
  const NEAR = 1e-7;
  let best: { far: number; at: Spot; normal: Spot } | undefined;
  const take = (far: number, normal: Spot) => {
    if (far > NEAR && (!best || far < best.far))
      best = { far, at: [x + u * far, y + v * far], normal };
  };
  if ("radius" in shape) {
    if (v < 0 && y > NEAR) take(-y / v, [0, -1]);
    const b = x * u + y * v;
    const far = -b + Math.sqrt(Math.max(0, b * b - (x * x + y * y) + shape.radius ** 2));
    take(far, [(x + u * far) / shape.radius, (y + v * far) / shape.radius]);
  } else {
    const { corners } = shape;
    corners.forEach(([ax, ay], i) => {
      const [bx, by] = corners[(i + 1) % corners.length]!;
      const long = Math.hypot(bx - ax, by - ay);
      // The corners go round anticlockwise, so outward is to the right of each side.
      const normal: Spot = [(by - ay) / long, -(bx - ax) / long];
      const toward = u * normal[0] + v * normal[1];
      if (toward > NEAR) take(((ax - x) * normal[0] + (ay - y) * normal[1]) / toward, normal);
    });
  }
  return best;
}

/**
 * Every part of one ray's path through a shape: where it is let in, bent, and shared between what gets
 * through and what is reflected at each face, down to a `least` share of the light.
 */
export function traceThrough(
  shape: Outline,
  entry: { readonly at: Spot; readonly normal: Spot; readonly along: Spot; readonly from: Spot },
  index: number,
  least = 0.015,
): Beam[] {
  const beams: Beam[] = [
    {
      from: entry.from,
      to: entry.at,
      along: entry.along,
      power: 1,
      inside: false,
      turns: 0,
      route: "",
    },
  ];
  /** A ray at a face, with `normal` pointing back at the side it comes from. */
  const face = (
    at: Spot,
    normal: Spot,
    along: Spot,
    power: number,
    inside: boolean,
    route: string,
  ) => {
    const cos = -(along[0] * normal[0] + along[1] * normal[1]);
    const angle = deg(Math.acos(Math.min(1, cos)));
    const [from, to] = inside ? [index, 1] : [1, index];
    const back = reflectedShare(angle, from, to);
    const mirrored: Spot = [along[0] + 2 * cos * normal[0], along[1] + 2 * cos * normal[1]];
    send(at, mirrored, power * back, inside, `${route}r`);
    const k = from / to;
    const left = 1 - k * k * (1 - cos * cos);
    if (left <= 0) return;
    const by = k * cos - Math.sqrt(left);
    send(
      at,
      [k * along[0] + by * normal[0], k * along[1] + by * normal[1]],
      power * (1 - back),
      !inside,
      `${route}t`,
    );
  };
  const send = (from: Spot, along: Spot, power: number, inside: boolean, route: string) => {
    if (power < least || route.length > 60) return;
    const next = inside ? meet(shape, from, along) : undefined;
    const turns = route.replaceAll("t", "").length;
    beams.push({ from, to: next?.at, along, power, inside, turns, route });
    if (next) face(next.at, [-next.normal[0], -next.normal[1]], along, power, true, route);
  };
  face(entry.at, entry.normal, entry.along, 1, false, "");
  return beams;
}

/**
 * A ray in a round dish about (0, 0), out through its thin wall into the air: where it meets the wall
 * and the way it goes on, or undefined where it is reflected there. `index` is the liquid's.
 */
export function throughDish(
  index: number,
  radius: number,
  [x, y]: Spot,
  [u, v]: Spot,
): { readonly at: Spot; readonly along: Spot } | undefined {
  const b = x * u + y * v;
  const far = -b + Math.sqrt(b * b - (x * x + y * y) + radius ** 2);
  const at: Spot = [x + u * far, y + v * far];
  const [nx, ny] = [at[0] / radius, at[1] / radius];
  const cos = u * nx + v * ny;
  const left = 1 - index * index * (1 - cos * cos);
  if (left <= 0) return undefined;
  const by = Math.sqrt(left) - index * cos;
  return { at, along: [index * u + by * nx, index * v + by * ny] };
}
