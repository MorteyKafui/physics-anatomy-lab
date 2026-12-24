/**
 * The Earth as a globe, turning, seen from the same place as the plane its satellites move in: 36°
 * above the equator. Coastlines are rough on purpose, a few points to each land, drawn by hand from
 * their longitudes and latitudes: enough to know which side is which and to see it turn.
 */

/** The drawing's tilt, shared with the plane of the orbit. */
export const RISE = (36 * Math.PI) / 180;
const [SIN, COS] = [Math.sin(RISE), Math.cos(RISE)];
const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Longitude and latitude, degrees, round each land. */
const LANDS: readonly (readonly (readonly [number, number])[])[] = [
  // Africa
  [
    [-6, 35],
    [10, 37],
    [20, 32],
    [32, 31],
    [37, 21],
    [43, 12],
    [51, 12],
    [47, 3],
    [40, -4],
    [40, -16],
    [35, -24],
    [30, -32],
    [19, -35],
    [15, -26],
    [12, -16],
    [13, -5],
    [9, 1],
    [9, 4],
    [4, 6],
    [-5, 5],
    [-8, 4],
    [-14, 9],
    [-17, 15],
    [-16, 23],
    [-10, 31],
  ],
  // Europe and Asia
  [
    [-9, 37],
    [-9, 43],
    [-2, 44],
    [-4, 48],
    [4, 52],
    [9, 57],
    [18, 55],
    [22, 60],
    [18, 62],
    [12, 57],
    [5, 60],
    [14, 68],
    [27, 71],
    [42, 67],
    [60, 69],
    [75, 72],
    [95, 76],
    [112, 74],
    [140, 73],
    [162, 69],
    [180, 68],
    [178, 63],
    [162, 60],
    [158, 52],
    [153, 59],
    [140, 57],
    [140, 50],
    [130, 43],
    [127, 35],
    [122, 39],
    [119, 35],
    [121, 28],
    [110, 20],
    [106, 18],
    [109, 12],
    [104, 9],
    [100, 13],
    [103, 2],
    [98, 8],
    [97, 17],
    [90, 22],
    [81, 15],
    [78, 8],
    [73, 18],
    [67, 25],
    [57, 26],
    [59, 21],
    [52, 16],
    [43, 13],
    [35, 28],
    [36, 36],
    [27, 37],
    [22, 37],
    [15, 45],
    [17, 40],
    [9, 44],
    [0, 40],
  ],
  // North America
  [
    [-166, 66],
    [-156, 71],
    [-128, 70],
    [-108, 68],
    [-94, 71],
    [-82, 68],
    [-94, 60],
    [-82, 55],
    [-78, 62],
    [-64, 59],
    [-56, 52],
    [-66, 45],
    [-76, 36],
    [-81, 31],
    [-80, 26],
    [-84, 30],
    [-97, 27],
    [-96, 19],
    [-88, 21],
    [-84, 11],
    [-79, 9],
    [-84, 9],
    [-94, 16],
    [-105, 20],
    [-113, 31],
    [-122, 37],
    [-124, 47],
    [-135, 58],
    [-150, 60],
    [-163, 55],
  ],
  // South America
  [
    [-78, 8],
    [-72, 12],
    [-61, 10],
    [-51, 4],
    [-45, -2],
    [-35, -7],
    [-39, -17],
    [-48, -27],
    [-58, -36],
    [-65, -43],
    [-68, -54],
    [-74, -50],
    [-73, -38],
    [-70, -20],
    [-76, -14],
    [-81, -5],
  ],
  // Greenland
  [
    [-70, 77],
    [-35, 83],
    [-20, 76],
    [-26, 69],
    [-43, 60],
    [-53, 67],
  ],
  // Australia
  [
    [114, -22],
    [122, -17],
    [131, -12],
    [137, -16],
    [142, -11],
    [146, -19],
    [153, -27],
    [150, -37],
    [140, -38],
    [131, -32],
    [116, -35],
  ],
  // Madagascar
  [
    [44, -17],
    [49, -13],
    [48, -25],
    [44, -24],
  ],
  // The great islands of the east
  [
    [96, 5],
    [105, -5],
    [114, -8],
    [117, 0],
    [118, 6],
    [110, 2],
    [103, 1],
  ],
  [
    [131, -1],
    [141, -3],
    [150, -10],
    [141, -9],
  ],
  // Antarctica, all the way round
  Array.from({ length: 24 }, (_, i) => [i * 15 - 180, -69 - 3 * Math.sin(i * 2.1)] as const),
];

/** Each point as a direction from the centre, with the equator's zero of longitude along x. */
const DIRECTIONS = LANDS.map((land) =>
  land.map(([lon, lat]) => {
    const [a, b] = [rad(lon), rad(lat)];
    return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)] as const;
  }),
);

/** Where a direction from the centre comes on a globe of radius 1, y down, and whether it faces us. */
export function facing(x: number, y: number, z: number) {
  return { x, y: -(y * SIN + z * COS), near: -y * COS + z * SIN };
}

/** The lands on a globe of radius `r`, turned `turn` radians: one path, y down, round 0, 0. */
export function landPath(r: number, turn: number): string {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  let d = "";
  for (const land of DIRECTIONS) {
    let seen = false;
    const points = land.map(([x, y, z]) => {
      const at = facing(x * c - y * s, x * s + y * c, z);
      if (at.near > 0) seen = true;
      // What is round the back is drawn on the rim, where the land goes out of sight.
      const out = at.near > 0 ? 1 : 1 / (Math.hypot(at.x, at.y) || 1);
      return `${(at.x * out * r).toFixed(1)} ${(at.y * out * r).toFixed(1)}`;
    });
    if (seen) d += `M${points.join("L")}Z`;
  }
  return d;
}

/** The near half of the equator, on the same globe. */
export const equatorPath = (r: number) =>
  `M${(-r).toFixed(1)} 0A${r.toFixed(1)} ${(r * SIN).toFixed(1)} 0 0 0 ${r.toFixed(1)} 0`;

/** A corner of the satellite, on the drawing: x along it, y away from us, z up. */
const corner = ([x, y, z]: readonly [number, number, number]) =>
  `${(x + y * 0.35).toFixed(1)} ${(-(y * SIN + z * COS)).toFixed(1)}`;
const face = (className: string, ...points: (readonly [number, number, number])[]) =>
  `<path class="${className}" d="M${points.map(corner).join("L")}Z"/>`;
/** A box between two corners: its top, front and right-hand side. */
const box = (
  name: string,
  [x0, y0, z0]: readonly [number, number, number],
  [x1, y1, z1]: readonly [number, number, number],
) =>
  face(`${name}-side`, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]) +
  face(`${name}-front`, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]) +
  face(`${name}-top`, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);

/** A satellite about 50 across: two wings of solar cells on a boom, a foil body, a dish. */
export const SATELLITE = (() => {
  const wing = (from: number, to: number) => {
    let cells = "";
    for (let x = from + 4; x < to - 1; x += 4)
      cells += `<path class="or-cell" d="M${corner([x, -5, 0.8])}L${corner([x, 5, 0.8])}"/>`;
    return (
      box("or-wing", [from, -5, 0], [to, 5, 0.8]) +
      cells +
      `<path class="or-cell" d="M${corner([from, 0, 0.8])}L${corner([to, 0, 0.8])}"/>`
    );
  };
  return (
    wing(-26, -9) +
    box("or-boom", [-9, -0.6, 0], [-4.5, 0.6, 1]) +
    box("or-foil", [-4.5, -4, -4], [4.5, 4, 5]) +
    `<path class="or-foil-line" d="M${corner([-4.5, -4, 1])}L${corner([4.5, -4, 1])}L${corner([4.5, 4, 1])}"/>` +
    box("or-boom", [4.5, -0.6, 0], [9, 0.6, 1]) +
    wing(9, 26) +
    // The dish, on a short mast in the middle of its top.
    `<path class="or-mast" d="M${corner([0, 0, 5])}L${corner([0, 0, 8])}"/>` +
    `<ellipse class="or-dish" cx="0" cy="${(-9.4 * COS).toFixed(1)}" rx="4.4" ry="2.6"/>` +
    `<circle class="or-feed" cx="0" cy="${(-9.4 * COS - 0.4).toFixed(1)}" r="0.8"/>`
  );
})();
