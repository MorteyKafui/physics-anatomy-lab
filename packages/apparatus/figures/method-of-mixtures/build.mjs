// The method of mixtures on a laboratory bench, drawn with the Anatomy kit (`../../kit`), for both
// practicals (WASSCE Experiments 62 and 64): the lagged copper calorimeter (a copper can on a felt
// pad inside an aluminium can, with a wooden lid that carries the thermometer and the copper
// stirrer), a glass beaker on a tripod and wire gauze over a Bunsen burner, a 100 cm³ measuring
// cylinder, a top-pan balance and the metal block on its thread. One drawing serves both
// practicals: each lab shows the parts its method uses. The water in each vessel, the
// thermometer's mercury, the balance's display, the lid's lift, the stirrer's stroke and where the
// block is are left to the app; this script draws everything else and fixes where those go.
//
//   node build.mjs            writes ../../src/mixtures-art.ts and mixtures.html (to look at)
//   node build.mjs --light    mixtures-light.html too
//   node build.mjs --audit    must end "audit passed"
//
// The figure does no physics: temperatures, volumes and masses come from packages/experiments.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as A from "../../kit/audit.mjs";
import { benchWith, solidOnly } from "../bench.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const THEME = process.argv.includes("--light") ? "light" : "dark";

// ---------- world: 1 unit = 2 mm, z up ----------
// x toward the viewer, y along the bench; plans in (u, x) with u = −y, to the right on screen.
const W = (u, x, z) => [x, -u, z];
const plan = (u0, u1, x0, x1, r = 1) => ({ x: x0, y: -u1, w: x1 - x0, d: u1 - u0, r });
const UP = [0, 0, 1];
const ALONG = [0, -1, 0];

const TOP = plan(-222, 222, -66, 74, 2);
const TOP_H = 14;
// The tripod and burner on the left, the beaker on the tripod's gauze.
const TRI = { u: -130, x: -6, ring: 26, legR: 38, z: 104 };
const GAUZE = { half: 34, h: 1 };
const BEAKER = { r: 18, h: 46, wall: 1, z: TRI.z + GAUZE.h };
const BURNER = { base: 13, tube: 3.6, top: 64 };
// The calorimeter in the middle.
const CAL = { u: 0, x: -14, outer: 31, outerH: 56, inner: 20, innerH: 46, pad: 4, wall: 0.8 };
const LID = { r: 34, z: CAL.outerH, h: 3.4 };
const THERMO = { du: -8, r: 1.5, top: 150, bulbZ: 12 };
// The thermometer's scale on the stem above the lid: 0 °C a little above the bung, 110 °C near
// the top.
THERMO.z0 = LID.z + LID.h + 10;
THERMO.perC = (THERMO.top - 8 - THERMO.z0) / 110;
const STIR = { du: 11, ring: [10, 13], ringZ: 9, top: 84 };
// The measuring cylinder at the front right; the balance at the back right.
const CYL = { u: 96, x: 44, base: 15, baseH: 3, r: 7.2, h: 92, scaleH: 81, wall: 0.7 };
const BAL = { u: 150, x: -22, w: 66, d: 74, h: 18, pan: 24 };
// The metal block: 100 g of metal, a short cylinder on a thread.
const BLOCK = { r: 6.5, h: 13, thread: 40 };

const FIT = [
  ...k.boxCorners(TOP, -TOP_H, 0),
  W(TRI.u, TRI.x, BEAKER.z + BEAKER.h + BLOCK.thread),
  W(CAL.u + THERMO.du, CAL.x, THERMO.top + 6),
];
const CAMERA = { pad: 14, azimuth: 26, elevation: 34 };
const WIDTH = 640;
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
const mat = (m, svg) => `<g data-material="${m}">${svg}</g>`;
const path3 = (points, closed = false) => k.pathOf(points.map(at), closed);
function planeMatrix(o, right, down) {
  const O = at(o);
  const R = at(add(o, right));
  const D = at(add(o, down));
  const f = (v) => Math.round(v * 1000) / 1000;
  return `matrix(${f(R[0] - O[0])} ${f(R[1] - O[1])} ${f(D[0] - O[0])} ${f(D[1] - O[1])} ${f(O[0])} ${f(O[1])})`;
}

// ---------- recorder ----------
// Taken apart: the block swings clear, the lid with what it carries lifts off the calorimeter,
// then the beaker off the gauze, one after another.
const ORDER = ["block", "lid", "beaker"];
const MOVES = { lid: [0, 0, 40], beaker: [0, 0, 30], block: [0, -46, 18] };
const R = A.recorder(P, { order: ORDER, spring: { stagger: 0.035 } });
function put(part, name, ref, svg, shapes, { piece = "", slot, ...rest } = {}) {
  return R.put({
    name,
    at: ref,
    svg,
    shapes: shapes.map(R.solid),
    part,
    piece,
    move: MOVES[piece] ?? [0, 0, 0],
    ...(slot ? { slot } : {}),
    ...rest,
  });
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
    under + (material ? mat(material, body) : body),
    [A.slab(p, z, h, { name, ground }, steps)],
    rest,
  );
}
function cyl(
  part,
  name,
  u,
  x,
  r,
  z,
  h,
  style,
  { steps = 20, extra = "", material, bevel = 0, ...rest } = {},
) {
  const [cx, cy] = W(u, x, 0);
  const body = S(k.cylinder(cx, cy, r, z, h, P, steps, bevel), style) + extra;
  return put(
    part,
    name,
    [cx, cy, z + h / 2],
    material ? mat(material, body) : body,
    [A.cylinder(cx, cy, r, z, h, { name })],
    rest,
  );
}
/** A turned part standing upright at (u, x) from z: its profile [[s, r]] up its axis. */
function turned(
  part,
  name,
  u,
  x,
  z,
  profile,
  style,
  { material, extra = "", steps, ...rest } = {},
) {
  const F = G.frameAlong(W(u, x, z), UP);
  const top = profile[profile.length - 1][0];
  const body = S(G.solidOf(profile, F, P, steps ? { steps } : {}), style) + extra;
  return put(
    part,
    name,
    W(u, x, z + top / 2),
    material ? mat(material, body) : body,
    [A.solid(F, profile, { name })],
    rest,
  );
}
/** An open vessel standing at (u, x) from z: outer radius r, height h, wall t, floor t. */
function cup(
  part,
  name,
  u,
  x,
  z,
  r,
  h,
  t,
  style,
  { material, extra = "", lip = 0, steps = 18, ...rest } = {},
) {
  const F = G.frameAlong(W(u, x, z), UP);
  const meridian = [
    [0, 0],
    [0, r],
    [h, r + lip],
    [h, r - t],
    [t, r - t],
    [t, 0],
  ];
  const body = S(G.lathe(meridian, F, P, { steps }), style) + extra;
  return put(
    part,
    name,
    W(u, x, z + h / 2),
    material ? mat(material, body) : body,
    [A.lathe(F, meridian, { name })],
    rest,
  );
}

/** Where the tripod's three feet stand. */
const TRIPOD_LEGS = [90, 210, 330].map((deg) => (deg * Math.PI) / 180);
const tripodFeet = TRIPOD_LEGS.map((a) => {
  return W(TRI.u + TRI.legR * Math.sin(a), TRI.x + TRI.legR * Math.cos(a), 0);
});

// ---------- the worktop ----------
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
      B.side(TOP, -TOP_H, 0, { along: "y", seed: 53 }) +
      B.wood(TOP, 0, { along: "y", seams: [-20, 50], seed: 5, gap: 4.8 }) +
      Ln([-20, 50].map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      // The tripod touches the bench at its three feet only; what it carries shades the bench.
      B.shadeRound("tripod", TRI.x, -TRI.u, 20, 0, 90, TOP, { touch: 0 }) +
      tripodFeet.map(([x, y]) => B.shadeRound("tripod", x, y, 1.6, 0, 60, TOP)).join("") +
      B.shadeRound("burner", TRI.x, -TRI.u, BURNER.base, 0, 14, TOP) +
      B.shadeRound("calorimeter", CAL.x, -CAL.u, CAL.outer, 0, CAL.outerH, TOP) +
      B.shadeRound("cylinder", CYL.x, -CYL.u, CYL.base, 0, CYL.baseH, TOP) +
      B.shadeRound("cylinder", CYL.x, -CYL.u, CYL.r, 0, CYL.h, TOP, { touch: 0 }) +
      B.gleam("cylinder", CYL.x, -CYL.u, CYL.r * 1.3, 0, TOP) +
      B.shade(
        "balance",
        plan(BAL.u - BAL.w / 2, BAL.u + BAL.w / 2, BAL.x - BAL.d / 2, BAL.x + BAL.d / 2),
        0,
        BAL.h,
        TOP,
      ),
  },
);

// ---------- the Bunsen burner ----------
{
  const { u, x } = TRI;
  turned(
    "burner",
    "burner.base",
    u,
    x,
    0,
    [
      [0, BURNER.base],
      [3, BURNER.base],
      [5, 9],
      [6, 5],
    ],
    { tone: "mid" },
    { material: "cast-iron", steps: 16 },
  );
  // The tube in two lengths either side of the air collar, which turns to open its holes.
  cyl(
    "burner",
    "burner.tube",
    u,
    x,
    BURNER.tube,
    6,
    8,
    { tone: "hi" },
    { material: "chrome", steps: 16 },
  );
  cyl(
    "burner",
    "burner.collar",
    u,
    x,
    BURNER.tube + 1.2,
    14,
    6,
    { tone: "mid" },
    { material: "brass", steps: 16 },
  );
  cyl(
    "burner",
    "burner.chimney",
    u,
    x,
    BURNER.tube,
    20,
    BURNER.top - 20,
    { tone: "hi" },
    { material: "chrome", steps: 16 },
  );
  // The gas tap's nozzle at the base's side.
  const F = G.frameAlong(W(u, x + 13.02, 1.6), [1, 0, 0]);
  put(
    "burner",
    "burner.inlet",
    G.pointOf(F, 5, 0, 0),
    mat(
      "brass",
      S(
        G.solidOf(
          [
            [0, 1.4],
            [9, 1.4],
            [9, 1],
            [12, 1],
          ],
          F,
          P,
          { steps: 12 },
        ),
        { tone: "mid" },
      ),
    ),
    [
      A.solid(
        F,
        [
          [0, 1.4],
          [9, 1.4],
          [9, 1],
          [12, 1],
        ],
        { name: "burner.inlet" },
      ),
    ],
  );
  // The flame: a pale blue cone over the tube's mouth.
  turned(
    "burner",
    "burner.flame",
    u,
    x,
    BURNER.top,
    [
      [0, 3.2],
      [6, 4.2, 1],
      [16, 3, 1],
      [26, 0.6, 1],
      [28, 0.1],
    ],
    { tone: "hi" },
    { material: "flame", steps: 8 },
  );
}

// ---------- the tripod and gauze ----------
{
  const { u, x } = TRI;
  for (const [i, a] of TRIPOD_LEGS.entries()) {
    const foot = W(u + TRI.legR * Math.sin(a), x + TRI.legR * Math.cos(a), 0);
    const head = W(u + TRI.ring * Math.sin(a), x + TRI.ring * Math.cos(a), TRI.z - 3);
    const dir = [head[0] - foot[0], head[1] - foot[1], head[2] - foot[2]];
    const len = Math.hypot(...dir);
    const F = G.frameAlong(foot, mul(dir, 1 / len));
    put(
      "tripod",
      `tripod.leg-${i}`,
      G.pointOf(F, len / 2, 0, 0),
      mat(
        "black-iron",
        S(
          G.solidOf(
            [
              [0, 1.5],
              [len, 1.5],
            ],
            F,
            P,
            { steps: 10 },
          ),
          { tone: "mid" },
        ),
      ),
      [
        A.solid(
          F,
          [
            [0, 1.5],
            [len, 1.5],
          ],
          { name: `tripod.leg-${i}`, ground: true },
        ),
      ],
    );
  }
  // The ring: a flat iron band the legs hold up.
  const F = G.frameAlong(W(u, x, TRI.z - 3), UP);
  const ring = [
    [0, TRI.ring + 2.2],
    [3, TRI.ring + 2.2],
    [3, TRI.ring - 2.2],
    [0, TRI.ring - 2.2],
  ];
  put(
    "tripod",
    "tripod.ring",
    W(u, x, TRI.z - 1.5),
    mat("black-iron", S(G.lathe(ring, F, P, { steps: 16 }), { tone: "mid" })),
    [A.lathe(F, ring, { name: "tripod.ring" })],
  );
  // The wire gauze with its ceramic centre.
  const g = plan(u - GAUZE.half, u + GAUZE.half, x - GAUZE.half, x + GAUZE.half, 0.5);
  const mesh = [];
  for (let d = -GAUZE.half + 8; d < GAUZE.half; d += 8) {
    mesh.push(
      k.lineOnTop(
        W(u - GAUZE.half, x + d, 0).slice(0, 2),
        W(u + GAUZE.half, x + d, 0).slice(0, 2),
        TRI.z + GAUZE.h,
        P,
      ),
    );
    mesh.push(
      k.lineOnTop(
        W(u + d, x - GAUZE.half, 0).slice(0, 2),
        W(u + d, x + GAUZE.half, 0).slice(0, 2),
        TRI.z + GAUZE.h,
        P,
      ),
    );
  }
  slab(
    "tripod",
    "tripod.gauze",
    g,
    TRI.z,
    GAUZE.h,
    { tone: "mid", flat: true },
    {
      bevel: 0,
      steps: 1,
      material: "steel",
      extra: Ln(mesh.join(""), { tone: "faint" }),
    },
  );
  cyl(
    "tripod",
    "tripod.centre",
    u,
    x,
    16,
    TRI.z + GAUZE.h,
    0.4,
    { tone: "hi", flat: true },
    { material: "enamel", steps: 28 },
  );
}

// ---------- the beaker (glass, a lip at its rim) ----------
cup(
  "beaker",
  "beaker.glass",
  TRI.u,
  TRI.x,
  BEAKER.z + 0.4,
  BEAKER.r,
  BEAKER.h,
  BEAKER.wall,
  { tone: "hi" },
  {
    material: "glass",
    piece: "beaker",
    extra: Ln(
      [10, 20, 30, 40]
        .map((h) =>
          G.arcOf(G.frameAlong(W(TRI.u, TRI.x, BEAKER.z), UP), h, BEAKER.r + 0.1, P, {
            from: 1.2,
            to: 2.2,
          }),
        )
        .join(""),
      { tone: "faint", free: true },
    ),
  },
);

// ---------- the calorimeter ----------
// The aluminium outer can, closed by the lagging packed round the copper can inside it: from above
// the lagging is a ring of felt, then the copper can's rim, then its inside, where the water is.
{
  const { u, x } = CAL;
  cyl(
    "calorimeter",
    "calorimeter.outer",
    u,
    x,
    CAL.outer,
    0,
    CAL.outerH,
    { tone: "mid" },
    {
      material: "aluminium",
      steps: 36,
      bevel: 0.8,
      extra:
        B.polish(x, -u, CAL.outer, 0.6, CAL.outerH - 1) +
        Ln(
          [CAL.outerH * 0.3, CAL.outerH * 0.62]
            .map((z) => G.arcOf(G.frameAlong(W(u, x, 0), UP), z, CAL.outer + 0.05, P))
            .join(""),
          { tone: "faint" },
        ),
    },
  );
  // Thin rings let into the can's top, drawn as their top faces: a ring of felt, the copper rim.
  const ring = (name, r0, r1, h, material, z = CAL.outerH) => {
    const F = G.frameAlong(W(u, x, z), UP);
    const m = [
      [0, r1],
      [h, r1],
      [h, r0],
      [0, r0],
    ];
    const circle = (rr) =>
      path3(
        Array.from({ length: 28 }, (_, i) =>
          W(
            u + rr * Math.cos((i / 28) * 2 * Math.PI),
            x + rr * Math.sin((i / 28) * 2 * Math.PI),
            z + h,
          ),
        ),
        true,
      );
    put(
      "calorimeter",
      name,
      W(u, x, z + h / 2),
      mat(
        material,
        `<g class="iso-solid"><path class="iso-top" fill-rule="evenodd" d="${circle(r1)}${circle(r0)}"/>${Ln(circle(r1) + circle(r0), { tone: "lo" })}</g>`,
      ),
      [A.lathe(F, m, { name })],
    );
  };
  ring("calorimeter.lagging", CAL.inner + 0.8, CAL.outer - 0.8, 0.2, "felt");
  ring("calorimeter.can", CAL.inner - CAL.wall, CAL.inner + 0.8, 0.4, "copper");
  // The inside of the copper can, in shadow: the water is drawn over it.
  cyl(
    "calorimeter",
    "calorimeter.inside",
    u,
    x,
    CAL.inner - CAL.wall,
    CAL.outerH,
    0.3,
    { tone: "lo", flat: true },
    { material: "copper", steps: 32 },
  );
}
// The lid (lifted off by the app when the student takes it off) and, through it, the thermometer
// in its rubber bung and the copper stirrer's rod.
{
  const { u, x } = CAL;
  const L = { piece: "lid", slot: "lid" };
  const lidZ = CAL.outerH + 0.4;
  cyl(
    "calorimeter",
    "lid.board",
    u,
    x,
    LID.r,
    lidZ,
    LID.h,
    { tone: "mid" },
    {
      material: "box-wood",
      steps: 44,
      bevel: 0.6,
      extra: B.woodRound(x, -u, LID.r - 1, lidZ + LID.h),
      ...L,
    },
  );
  const lidTop = lidZ + LID.h;
  {
    const F = G.frameAlong(W(u + THERMO.du, x, lidTop), UP);
    const m = [
      [0, 3.6],
      [4, 3.2],
    ];
    put(
      "calorimeter",
      "lid.bung",
      W(u + THERMO.du, x, lidTop + 2),
      mat("black-plastic", S(G.solidOf(m, F, P, { steps: 12 }), { tone: "mid" })),
      [A.solid(F, m, { name: "lid.bung" })],
      L,
    );
  }
  // The thermometer stands in the bung; the stirrer's rod in its hole in the lid.
  const stemZ = lidTop + 4;
  turned(
    "thermometer",
    "thermometer.stem",
    u + THERMO.du,
    x,
    stemZ,
    [
      [0, THERMO.r],
      [THERMO.top - stemZ - 2, THERMO.r],
      [THERMO.top - stemZ, 0.6, 1],
    ],
    { tone: "hi" },
    {
      material: "glass",
      steps: 10,
      ...L,
      extra: (() => {
        // The engraved scale: a tick every 10 °C on the stem's front, 0 to 110 °C.
        const ticks = [];
        for (let c = 0; c <= 110; c += 10) {
          const z = THERMO.z0 + c * THERMO.perC;
          ticks.push(
            path3([
              W(u + THERMO.du - 1.4, x + THERMO.r, z),
              W(u + THERMO.du + 1.4, x + THERMO.r, z),
            ]),
          );
        }
        return Ln(ticks.join(""), { tone: "mid", free: true });
      })(),
    },
  );
  const su = u + STIR.du;
  cyl(
    "stirrer",
    "stirrer.rod",
    su,
    x,
    0.8,
    lidTop,
    STIR.top - lidTop,
    { tone: "hi" },
    { material: "copper", steps: 10, slot: "stirrer", piece: "lid" },
  );
  turned(
    "stirrer",
    "stirrer.handle",
    su,
    x,
    STIR.top,
    [
      [0, 3],
      [2, 3],
      [2, 1],
      [5, 1],
    ],
    { tone: "mid" },
    { material: "black-plastic", slot: "stirrer", piece: "lid", steps: 12 },
  );
}

// ---------- the measuring cylinder ----------
{
  const { u, x } = CYL;
  turned(
    "cylinder",
    "cylinder.foot",
    u,
    x,
    0,
    [
      [0, CYL.base],
      [CYL.baseH, CYL.base - 1],
      [CYL.baseH, CYL.r + 2],
    ],
    { tone: "hi" },
    { material: "glass", steps: 24 },
  );
  const F = G.frameAlong(W(u, x, CYL.baseH), UP);
  const ticks = [];
  for (let v = 10; v <= 100; v += 10) {
    const z = CYL.baseH + 2 + (v / 100) * CYL.scaleH;
    ticks.push(path3([W(u - 3.2, x + CYL.r + 0.05, z), W(u + 3.2, x + CYL.r + 0.05, z)]));
  }
  cup(
    "cylinder",
    "cylinder.tube",
    u,
    x,
    CYL.baseH,
    CYL.r,
    CYL.h,
    CYL.wall,
    { tone: "hi" },
    {
      material: "glass",
      lip: 0.6,
      extra: Ln(ticks.join(""), { tone: "mid", free: true }),
    },
  );
  void F;
}

// ---------- the top-pan balance ----------
const BAL_FACE = (() => {
  const { u, x } = BAL;
  const body = plan(u - BAL.w / 2, u + BAL.w / 2, x - BAL.d / 2, x + BAL.d / 2, 3);
  slab(
    "balance",
    "balance.body",
    body,
    0,
    BAL.h,
    { tone: "mid" },
    {
      bevel: 1.2,
      material: "black-plastic",
      inner: Ln(k.sideSeam(body, 6, P, 3), { tone: "faint" }),
    },
  );
  // The display window, let into the body's sloping front edge: a flat dark panel on top.
  const win = plan(u - 20, u + 8, x + BAL.d / 2 - 14, x + BAL.d / 2 - 4, 0.4);
  slab(
    "balance",
    "balance.display",
    win,
    BAL.h,
    0.4,
    { tone: "hi", flat: true },
    { bevel: 0, steps: 1, material: "lcd" },
  );
  // Two buttons beside it.
  for (const [i, du] of [16, 24].entries())
    cyl(
      "balance",
      `balance.key-${i}`,
      u + du,
      x + BAL.d / 2 - 9,
      2.4,
      BAL.h,
      1.2,
      { tone: "mid" },
      { material: "steel", steps: 14 },
    );
  // The pan on its stem.
  cyl(
    "balance",
    "balance.stem",
    u,
    x - 8,
    3,
    BAL.h,
    3,
    { tone: "mid" },
    { material: "steel", steps: 14 },
  );
  turned(
    "balance",
    "balance.pan",
    u,
    x - 8,
    BAL.h + 3,
    [
      [0, 4],
      [0.6, BAL.pan],
      [1.8, BAL.pan],
    ],
    { tone: "hi" },
    { material: "steel", steps: 16 },
  );
  return { origin: W(u - 18, x + BAL.d / 2 - 5, BAL.h + 0.5), panTop: W(u, x - 8, BAL.h + 4.8) };
})();

// ---------- the metal block on its thread (drawn by the app where it is) ----------
const BLOCK_AT = W(TRI.u, TRI.x, BEAKER.z + BEAKER.h + 14);
{
  const [bx, by] = BLOCK_AT;
  const z0 = BLOCK_AT[2];
  put(
    "block",
    "block.metal",
    [bx, by, z0 + BLOCK.h / 2],
    mat("brass", S(k.cylinder(bx, by, BLOCK.r, z0, BLOCK.h, P, 16, 0.6), { tone: "mid" })),
    [A.cylinder(bx, by, BLOCK.r, z0, BLOCK.h, { name: "block.metal", ground: true })],
    { piece: "block", slot: "block" },
  );
  const eyeF = G.frameAlong([bx, by, z0 + BLOCK.h], UP);
  put(
    "block",
    "block.eye",
    [bx, by, z0 + BLOCK.h + 1.5],
    mat(
      "steel",
      S(
        G.solidOf(
          [
            [0, 1.4],
            [3, 1.4],
            [3, 0.6],
          ],
          eyeF,
          P,
          { steps: 10 },
        ),
        { tone: "mid" },
      ),
    ),
    [
      A.solid(
        eyeF,
        [
          [0, 1.4],
          [3, 1.4],
          [3, 0.6],
        ],
        { name: "block.eye", ground: true },
      ),
    ],
    { piece: "block", slot: "block" },
  );
}

// ---------- settle, then write ----------
A.settle(R, P);
R.items.sort((a, b) => a.key - b.key);
if (process.argv.includes("--sizes"))
  console.log(
    R.items
      .map((i) => [i.svg.length, i.name])
      .sort((a, b) => b[0] - a[0])
      .slice(0, 16),
  );

const pt = (p) => at(p).map(round);
const vec = (d) => k.axisVector(P, d).map((v) => round(v * 1000) / 1000);
const tidy = (svg) => svg.replace(/(\d+\.\d)\d+/g, "$1");
const MATERIAL = { bench: "bench-wood" };

/** Each piece's way out on a part card's taken-apart view, as the part really comes apart. */
function cardMove(name) {
  if (name === "calorimeter.can") return [0, 0, 30];
  if (name === "calorimeter.lagging") return [0, 0, 16];
  if (name.startsWith("lid.")) return [0, 0, 70];
  if (name === "calorimeter.inside") return [0, 0, 24];
  if (name === "thermometer.stem") return [0, 0, 8];
  if (name === "stirrer.handle") return [0, 0, 8];
  if (name === "burner.flame") return [0, 0, 10];
  if (name === "burner.collar") return [0, 0, 18];
  if (name === "burner.tube") return [0, 0, 12];
  if (name === "burner.inlet") return [10, 0, 0];
  if (name === "tripod.gauze" || name === "tripod.centre") return [0, 0, 16];
  if (name === "cylinder.tube") return [0, 0, 8];
  if (name === "balance.pan") return [0, 0, 16];
  if (name === "balance.stem") return [0, 0, 8];
  if (name === "block.eye") return [0, 0, 6];
  return [0, 0, 0];
}
/** The items the app draws over: the water goes after them; the flame goes out with the burner. */
const TAGS = {
  "calorimeter.inside": "inside",
  "beaker.glass": "glass",
  "cylinder.tube": "glass",
  "burner.flame": "flame",
};
const items = R.items.map((item) => {
  const move = cardMove(item.name);
  return {
    part: item.part,
    ...(item.slot ? { slot: item.slot } : {}),
    ...(TAGS[item.name] ? { tag: TAGS[item.name] } : {}),
    key: round(item.key),
    ...(move.some((v) => v) ? { card: vec(move) } : {}),
    svg: tidy(item.svg),
  };
});
const boxes = {};
for (const item of R.items) {
  const nums = [...solidOnly(item.svg).matchAll(/ d="([^"]+)"/g)].flatMap((m) =>
    m[1].match(/-?[\d.]+/g).map(Number),
  );
  const b = (boxes[item.part] ??= [Infinity, Infinity, -Infinity, -Infinity]);
  for (let i = 0; i + 1 < nums.length; i += 2) {
    b[0] = Math.min(b[0], nums[i]);
    b[1] = Math.min(b[1], nums[i + 1]);
    b[2] = Math.max(b[2], nums[i]);
    b[3] = Math.max(b[3], nums[i + 1]);
  }
}
for (const key of Object.keys(boxes)) boxes[key] = boxes[key].map(round);
const VB = A.cameraBasis(P).V;
const apartOut = Object.fromEntries(
  ORDER.map((p) => [p, { by: vec(MOVES[p]), lift: round(G.dot3(MOVES[p], VB)) }]),
);
/** A vessel's water: its floor's centre, the screen axes of its radius, and its radius in units. */
const vessel = (u, x, floor, r, perCm3) => ({
  floor: pt(W(u, x, floor)),
  ex: vec([1, 0, 0]),
  ey: vec([0, -1, 0]),
  r,
  up: vec(UP),
  perCm3,
});
const letters = {
  calorimeter: pt(W(CAL.u - CAL.outer - 8, CAL.x + 10, CAL.outerH + 10)),
  thermometer: pt(W(CAL.u + THERMO.du - 10, CAL.x, THERMO.top - 40)),
  stirrer: pt(W(CAL.u + STIR.du + 10, CAL.x, STIR.top + 2)),
  beaker: pt(W(TRI.u - BEAKER.r - 8, TRI.x, BEAKER.z + BEAKER.h)),
  tripod: pt(W(TRI.u - TRI.legR - 6, TRI.x + 10, TRI.z - 30)),
  burner: pt(W(TRI.u + 14, TRI.x + 18, 14)),
  cylinder: pt(W(CYL.u + CYL.r + 8, CYL.x, CYL.h - 10)),
  balance: pt(W(BAL.u + BAL.w / 2 + 6, BAL.x, BAL.h + 6)),
  block: pt(W(TRI.u + BEAKER.r + 10, TRI.x, BEAKER.z + BEAKER.h + 8)),
};
const PARTS = [
  "bench",
  "calorimeter",
  "thermometer",
  "stirrer",
  "beaker",
  "tripod",
  "burner",
  "cylinder",
  "balance",
  "block",
];

const ts = `// Generated by packages/apparatus/figures/method-of-mixtures/build.mjs from the Anatomy kit. Do
// not edit: change build.mjs and run it again (\`node build.mjs --audit\` must pass).

export type MixturesArtPart = ${PARTS.map((p) => JSON.stringify(p)).join(" | ")};

/** One drawn item, in painter's order. \`slot\` marks a piece the app moves. */
export interface MixturesArtItem {
  part: MixturesArtPart;
  slot?: "lid" | "stirrer" | "block";
  /** "inside": the calorimeter's inside; "glass": a glass vessel the water is seen through; "flame": the burner's flame. */
  tag?: "inside" | "glass" | "flame";
  /** Its way out on a part card's taken-apart view, on screen. */
  card?: [number, number];
  key: number;
  svg: string;
}

export interface MixturesVessel {
  /** The inside floor's centre, the screen axes of a unit radius (x and y), its inside radius in units, up per unit, units per cm³. */
  floor: [number, number];
  ex: [number, number];
  ey: [number, number];
  r: number;
  up: [number, number];
  perCm3: number;
}

export const MIXTURES_ART = {
  width: ${WIDTH},
  height: ${HEIGHT},
  materials: ${JSON.stringify(MATERIAL)} as Partial<Record<MixturesArtPart, string>>,
  /** The water in each vessel, drawn by the app. */
  vessels: {
    calorimeter: ${JSON.stringify(vessel(CAL.u, CAL.x, CAL.outerH - CAL.innerH, CAL.inner - CAL.wall, (1 / (Math.PI * ((CAL.inner - CAL.wall) * 0.2) ** 2)) * 5))},
    beaker: ${JSON.stringify(vessel(TRI.u, TRI.x, BEAKER.z + 0.4 + BEAKER.wall, BEAKER.r - BEAKER.wall, (1 / (Math.PI * ((BEAKER.r - BEAKER.wall) * 0.2) ** 2)) * 5))},
    cylinder: ${JSON.stringify({ ...vessel(CYL.u, CYL.x, CYL.baseH + 2, CYL.r - CYL.wall, CYL.scaleH / 100) })},
  } as Record<"calorimeter" | "beaker" | "cylinder", MixturesVessel>,
  /** The calorimeter's inside rim: water is seen through it when the lid is off. */
  rim: { centre: ${JSON.stringify(pt(W(CAL.u, CAL.x, CAL.outerH + 0.3)))}, r: ${CAL.inner - CAL.wall} },
  /** The lid lifted off, with the thermometer and stirrer it carries, and the stirrer's stroke, on screen. */
  lidOff: ${JSON.stringify(vec([0, 0, 30]))},
  stroke: ${JSON.stringify(vec([0, 0, 10]))},
  /** The thermometer's mercury: its column's foot (0 °C) and the way up per °C, on screen. */
  mercury: { zero: ${JSON.stringify(pt(W(CAL.u + THERMO.du, CAL.x + 0.6, THERMO.z0)))}, perC: ${JSON.stringify(vec([0, 0, THERMO.perC]))}, max: 110 },
  /** The balance's display: a transform that lays text on it, in units of 1. */
  display: ${JSON.stringify(planeMatrix(BAL_FACE.origin, [0, -1, 0], [1, 0, 0]))},
  /** Where the block hangs at rest (in the air over the beaker), and its other places, on screen. */
  blockAt: {
    beaker: ${JSON.stringify(vec([0, 0, -(BEAKER.h + 14 - 6)]))},
    air: [0, 0],
    calorimeter: ${JSON.stringify(vec(add(W(CAL.u, CAL.x, CAL.outerH - BLOCK.h - 8), mul(BLOCK_AT, -1))))},
    balance: ${JSON.stringify(vec(add(BAL_FACE.panTop, mul(BLOCK_AT, -1))))},
  } as Record<"beaker" | "air" | "calorimeter" | "balance", [number, number]>,
  /** The block's thread: from the block's eye up this far, on screen. */
  thread: { from: ${JSON.stringify(pt(add(BLOCK_AT, [0, 0, BLOCK.h + 3])))}, up: ${JSON.stringify(vec([0, 0, BLOCK.thread]))} },
  letters: ${JSON.stringify(letters)} as Record<string, [number, number]>,
  boxes: ${JSON.stringify(boxes)} as Record<string, [number, number, number, number]>,
  apart: { order: ${JSON.stringify(ORDER)}, stagger: 0.1, out: ${JSON.stringify(apartOut)} as Record<string, { by: [number, number]; lift: number }> },
  items: ${JSON.stringify(items)} as MixturesArtItem[],
} as const;
`;
// A point repeated along a path draws nothing: drop the repeats (the lab's JavaScript budget).
writeFileSync(
  join(HERE, "..", "..", "src", "mixtures-art.ts"),
  ts.replace(/L(-?[\d.]+ -?[\d.]+)(?:L\1(?![\d.]))+/g, "L$1"),
);

const body = R.items
  .map(
    (item) =>
      `<g class="it" data-name="${item.name}" data-material="${MATERIAL[item.part] ?? ""}">${item.svg}</g>`,
  )
  .join("");
const CSS = readFileSync(
  join(HERE, "..", "..", "..", "ui", "src", "materials.css"),
  "utf8",
).replace(
  /:root:not\(\[data-colour="line"\]\)/,
  process.argv.includes("--line") ? ".never" : ":root",
);
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: "The method of mixtures on a laboratory bench.",
  body: [body],
});
const page = k.pageHtml({
  title: "Method of mixtures",
  theme: THEME,
  body: `<style>${CSS}</style>${k.plateHtml({ fig: "Fig 1", title: "Method of mixtures", hint: "", readout: "", body: `<div class="iso-stage">${svg}</div>` })}`,
  width: WIDTH + 60,
});
writeFileSync(join(HERE, THEME === "light" ? "mixtures-light.html" : "mixtures.html"), page);
console.log("wrote", `${(ts.length / 1024).toFixed(0)} KB art`, `${R.items.length} items`);
A.auditOrExit(R, P, {});
