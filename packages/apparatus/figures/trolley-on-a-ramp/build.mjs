// A trolley on a ramp, drawn with the Anatomy kit (../../kit): a long worktop, a retort stand that
// holds the ramp's upper end, and the block its foot turns on.
//
//   node build.mjs --module   writes ../../src/trolley-on-a-ramp/art.ts
//   bun page.ts               trolley-on-a-ramp-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed"
//
// With --pull as well it is the other bench: a table, a level track on two feet, a pulley at its end
// for the thread, and a tray of sand on the floor for the hanging mass to land in (art-pull.ts).
//
// The figure does no physics. The ramp, the clamp, the motion sensor and the trolley are drawn by the
// app (src/trolley-on-a-ramp/live.tsx), because they tilt or move.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as A from "../../kit/audit.mjs";
import { benchWith } from "../bench.mjs";
import { compactSvg } from "../compact-svg.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

// ---------- world: 1 unit = 5 mm, z up ----------
// x runs toward the viewer; plans are written in (u, x) with u = -y, to the screen's right.
const W = (u, x, z) => [x, -u, z];
const plan = (u0, u1, x0, x1, r = 1) => ({ x: x0, y: -u1, w: x1 - x0, d: u1 - u0, r });

const PULL = process.argv.includes("--pull");
const TOP = PULL ? plan(-226, 200, -40, 32, 2) : plan(-236, 226, -52, 44, 2);
const TOP_H = 12;
/** The ramp, 2 m long, turns about its foot. */
const FOOT = { u: 196, z: PULL ? 16 : 10 };
/** The pulley, past the end of the track: its middle, its groove, and how far the thread hangs out. */
const PULLEY = { u: 209, z: FOOT.z + 2.7, r: 6 };
const FLOOR = { z: -190, top: plan(-226, 236, -46, 40, 2), h: 4 };
const TRAY = plan(PULLEY.u + PULLEY.r - 17, PULLEY.u + PULLEY.r + 17, -15, 15, 1.5);
const SAND = FLOOR.z + 10;
const STAND = { u: -146, x: -24, tall: 178, r: 1.6 };
const STEEPEST = (20 * Math.PI) / 180;

const FIT = PULL
  ? [...k.boxCorners(FLOOR.top, FLOOR.z - FLOOR.h, FLOOR.z), W(-204, 0, 72), W(196, 0, 72)]
  : [
      ...k.boxCorners(TOP, -TOP_H, 0),
      W(STAND.u, STAND.x, STAND.tall),
      W(FOOT.u - 400 * Math.cos(STEEPEST), 0, FOOT.z + 400 * Math.sin(STEEPEST) + 26),
    ];
// Nearly square on, so that a gentle slope is seen to go down; and quite so, for a level one.
const CAMERA = { pad: 12, azimuth: PULL ? 0 : 7, elevation: 20 };
const WIDTH = 720;
const HEIGHT = (() => {
  const trial = k.fitProjection(FIT, WIDTH, 2000, CAMERA);
  const ys = FIT.map((p) => k.iso(p, trial)[1]);
  return Math.ceil(Math.max(...ys) - Math.min(...ys) + 2 * CAMERA.pad);
})();
const P = k.fitProjection(FIT, WIDTH, HEIGHT, CAMERA);
const B = benchWith(P);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const Dots = (points, style) => k.dotsSvg(points, style);
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const round = (v) => Math.round(v * 100) / 100;
function planeMatrix(o, right, down) {
  const O = at(o);
  const R = at(add(o, right));
  const D = at(add(o, down));
  const f = (v) => Math.round(v * 1000) / 1000;
  return `matrix(${f(R[0] - O[0])} ${f(R[1] - O[1])} ${f(D[0] - O[0])} ${f(D[1] - O[1])} ${f(O[0])} ${f(O[1])})`;
}
const path3 = (points, closed = false) => k.pathOf(points.map(at), closed);

// ---------- recorder ----------
const R = A.recorder(P, {});
function put(part, name, ref, svg, shapes, extra = {}) {
  return R.put({ name, at: ref, svg, shapes: shapes.map(R.solid), part, piece: part, ...extra });
}
function slab(
  part,
  name,
  p,
  z,
  h,
  style,
  {
    steps = 3,
    bevel = 0.5,
    extra = "",
    inner = "",
    under = "",
    ground = false,
    material,
    ...rest
  } = {},
) {
  const body = S(k.slabOf(p, z, h, P, steps, bevel), { ...style, inner }) + extra;
  return put(
    part,
    name,
    [p.x + p.w / 2, p.y + p.d / 2, z + h / 2],
    under + (material ? `<g data-material="${material}">${body}</g>` : body),
    [A.slab(p, z, h, { name, ground }, steps)],
    rest,
  );
}
function cyl(
  part,
  name,
  cx,
  cy,
  r,
  z,
  h,
  style,
  { steps = 20, extra = "", material, ...rest } = {},
) {
  const body = S(k.cylinder(cx, cy, r, z, h, P, steps), style) + extra;
  return put(
    part,
    name,
    [cx, cy, z + h / 2],
    material ? `<g data-material="${material}">${body}</g>` : body,
    [A.cylinder(cx, cy, r, z, h, { name })],
    rest,
  );
}

const M = (material, svg) => `<g data-material="${material}">${svg}</g>`;
/** A turned part: its profile along an axis from a point. */
function turned(
  part,
  name,
  from,
  axis,
  profile,
  material,
  { steps = 22, tone = "mid", extra = "", ...rest } = {},
) {
  const F = G.frameAlong(from, axis);
  put(
    part,
    name,
    G.pointOf(F, (profile[0][0] + profile.at(-1)[0]) / 2, 0, 0),
    M(material, S(G.solidOf(profile, F, P, { steps }), { tone })) + extra,
    [A.solid(F, profile, { name })],
    rest,
  );
}

// ---------- the worktop ----------
if (PULL) {
  // The floor, the table's legs and the rail between them, back to front.
  slab(
    "bench",
    "floor",
    FLOOR.top,
    FLOOR.z - FLOOR.h,
    FLOOR.h,
    { tone: "lo" },
    { bevel: 1, ground: true, material: "cast-iron" },
  );
  for (const [name, u, x] of [
    ["back-left", -208, -30],
    ["back-right", 176, -30],
    ["front-left", -208, 20],
    ["front-right", 176, 20],
  ])
    slab(
      "bench",
      `leg.${name}`,
      plan(u, u + 10, x, x + 8, 0.6),
      FLOOR.z,
      -TOP_H - FLOOR.z,
      { tone: "mid" },
      { bevel: 0.4, material: "bench-wood" },
    );
  slab(
    "bench",
    "rail",
    plan(-198, 176, -28.5, -23.5, 0.4),
    FLOOR.z + 34,
    9,
    { tone: "lo" },
    { bevel: 0.4, material: "bench-wood" },
  );
  slab(
    "tray",
    "tray.box",
    TRAY,
    FLOOR.z,
    8,
    { tone: "mid" },
    { bevel: 0.8, material: "black-plastic" },
  );
  const inside = { x: TRAY.x + 2, y: TRAY.y + 2, w: TRAY.w - 4, d: TRAY.d - 4, r: 1 };
  slab(
    "tray",
    "tray.sand",
    inside,
    FLOOR.z + 8,
    2,
    { tone: "hi" },
    { bevel: 0.6, material: "brass" },
  );
}
const base = plan(STAND.u - 24, STAND.u + 24, STAND.x - 13, STAND.x + 13, 2);
const block = plan(FOOT.u - 7, FOOT.u + 7, -14, 14, 1);
{
  const seams = [-20, 12];
  const planks = seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join("");
  slab(
    "bench",
    "bench.top",
    TOP,
    -TOP_H,
    TOP_H,
    { tone: "lo" },
    {
      bevel: 1,
      ground: true,
      inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
      extra:
        B.side(TOP, -TOP_H, 0, { along: "y", seed: 5 }) +
        B.wood(TOP, 0, { along: "y", seams, seed: 63, gap: 4.6 }) +
        Ln(planks, { tone: "faint" }) +
        (PULL ? "" : B.shade("stand", base, 0, 5, TOP) + B.shade("foot", block, 0, 8, TOP)),
    },
  );
}

// ---------- the level track's feet, and the pulley's bracket on its end ----------
if (PULL) {
  for (const [name, u] of [
    ["left", -190],
    ["right", 170],
  ])
    slab(
      "ramp",
      `foot.${name}`,
      plan(u, u + 14, -13, 13, 1),
      0,
      FOOT.z - 5,
      { tone: "mid" },
      { bevel: 0.8, material: "black-plastic" },
    );
  // A plate that stands on the table and holds the pulley's axle past its edge.
  slab(
    "pulley",
    "pulley.bracket",
    plan(187, PULLEY.u + 3, -5.2, -2.2, 0.6),
    0,
    PULLEY.z + 3,
    { tone: "mid" },
    { bevel: 0.4, material: "cast-iron" },
  );
  turned(
    "pulley",
    "pulley.back",
    W(PULLEY.u, -2.2, PULLEY.z),
    [1, 0, 0],
    [
      [0, 0],
      [0, PULLEY.r + 1.4],
      [1.4, PULLEY.r + 1.4],
      [2.2, PULLEY.r],
      [3.4, PULLEY.r + 1.4],
      [4.8, PULLEY.r + 1.4],
      [4.8, 0],
    ],
    "aluminium",
    { steps: 28 },
  );
} else {
  slab("stand", "stand.base", base, 0, 5, { tone: "mid" }, { bevel: 1, material: "cast-iron" });
  const [rx, ry] = W(STAND.u, STAND.x, 0);
  cyl(
    "stand",
    "stand.boss",
    rx,
    ry,
    4,
    5,
    3,
    { tone: "mid" },
    { steps: 20, material: "cast-iron" },
  );
  cyl(
    "stand",
    "stand.rod",
    rx,
    ry,
    STAND.r,
    8,
    STAND.tall - 8,
    { tone: "hi" },
    {
      steps: 14,
      material: "chrome",
    },
  );
  slab(
    "foot",
    "foot.block",
    block,
    0,
    7,
    { tone: "mid" },
    { bevel: 0.8, material: "black-plastic" },
  );
}

// ---------- settle, then write ----------
A.settle(R, P);
const ordered = [...R.items].sort((a, b) => a.key - b.key);
const one = (i) =>
  `<g class="it tr-part" data-piece="${i.part === "foot" ? "ramp" : i.part}"${i.part === "bench" ? ' data-material="bench-wood"' : ""}>${i.svg}</g>`;
const rig =
  ordered.map(one).join("") +
  `<g data-draw="shadow"></g>` +
  `<g class="tr-part" data-piece="ramp" data-draw="ramp"></g>` +
  `<g data-draw="marks"></g>` +
  `<g class="tr-part" data-piece="trolley" data-draw="trolley"></g>` +
  `<g class="tr-part" data-piece="sensor" data-draw="sensor"></g>` +
  (PULL
    ? `<g class="tr-part" data-piece="pulley" data-draw="pulley"></g><g data-draw="thread"></g>` +
      `<g class="tr-part" data-piece="hanger" data-draw="hanger"></g>`
    : "");
const LABEL = PULL
  ? "A small trolley on a long level track on a wooden table. A thread runs from it over a pulley at the end of the track to slotted masses on a hanger, over a tray of sand on the floor."
  : "A long aluminium ramp on a wooden worktop, its upper end held by a clamp on a retort stand. A small trolley stands on it, and a motion sensor at the top looks down the ramp.";
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: LABEL,
  body: `<g class="tr-rig">${rig}</g>`,
  className: "tr-svg",
});
const round6 = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
const layout = {
  P,
  width: WIDTH,
  height: HEIGHT,
  foot: FOOT,
  ...(PULL ? { pulley: PULLEY, sand: SAND } : { stand: STAND }),
  perMetre: 200,
};
const NAME = PULL ? "PULL" : "TROLLEY";
const FILE = PULL ? "art-pull.ts" : "art.ts";
if (process.argv.includes("--module")) {
  const ts = `// Generated by packages/apparatus/figures/trolley-on-a-ramp/build.mjs --module${PULL ? " --pull" : ""}. Do not edit by hand.
// The bench's static drawing (the kit's audited items) and the layout the live layer needs. The
// physics is not here: the app takes it from @pa/physics. Points are [u, x, z]: to the right, toward
// the viewer, and up, in units of 5 mm.
export const ${NAME}_SVG = ${JSON.stringify(compactSvg(svg))};

export const ${NAME}_LAYOUT = ${JSON.stringify(layout, (key, v) => round6(v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "trolley-on-a-ramp", FILE), ts);
  console.log(`wrote ${FILE}`, `${(ts.length / 1024).toFixed(0)} KB`, `${R.items.length} items`);
}
A.auditOrExit(R, P, {});
