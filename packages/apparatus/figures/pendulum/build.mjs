// The simple pendulum at the edge of a laboratory bench, drawn with the Anatomy kit (`../../kit`),
// as the WASSCE guide sets it up: a retort stand on the bench, its clamp reaching past the edge,
// the thread gripped between the two halves of a split cork, the bob hanging below the bench top.
// A digital stopwatch and a metre rule lie on the bench.
//
//   node build.mjs            writes ../../src/pendulum-art.ts (the items the app draws)
//                             and pendulum.html (a page to look at, capture and line-check)
//   node build.mjs --light    pendulum-light.html too
//   node build.mjs --audit    must end "audit passed"
//   node ../../kit/scripts/lines.mjs pendulum.html   must print "line ends: 0"
//
// The figure does no physics. The swing, the stopwatch's reading and the length come from
// packages/experiments at run time; this script only fixes where the parts are.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as A from "../../kit/audit.mjs";
import { benchWith, solidOnly } from "../bench.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const THEME = process.argv.includes("--light") ? "light" : "dark";

// ---------- world: 1 unit = 2 mm, z up, the bench edge along y at x = 0 ----------
const PER_M = 500;
const TOP = { x: -190, y: -130, w: 190, d: 260, r: 2 }; // the worktop
const TOP_H = 18;
const APRON = { x: -176, y: -116, w: 162, d: 232, r: 0 };
const APRON_Z = -58;
const LEG = 18;
const LEGS = [
  [-168, -108],
  [-168, 108 - LEG],
  [-36, -108],
  [-36, 108 - LEG],
];
const FLOOR = -310;

// The retort stand.
const BASE = { x: -156, y: -36, w: 128, d: 72, r: 4 };
const BASE_H = 7;
const ROD = [-44, 0];
const ROD_R = 6;
const ROD_TOP = 330;
const BOSS = { x: ROD[0] - 11, y: -11, w: 22, d: 22, r: 2 };
const ARM_Z = 280;
const BOSS_Z = [ARM_Z - 12, ARM_Z + 12];
const ARM_R = 4;
const ARM_END = 30; // where the arm meets the clamp's yoke
const JAW = { x0: 30, x1: 60, z0: ARM_Z - 9, z1: ARM_Z + 9, t: 5 };
const CORK = { x: 47, r: 6, z0: ARM_Z - 15, z1: ARM_Z + 13 };
/** The pivot: the bottom of the split in the cork, where the thread leaves it. */
const PIVOT = [CORK.x, 0, CORK.z0];
/** Tied round the clamp's arm instead (the wrong way): the thread hangs from the arm's underside. */
const ARM_TIE = [BOSS.x + BOSS.w + 8, 0, ARM_Z - ARM_R];
const BOB_R = 7;

// On the bench: the stopwatch and the metre rule.
// The stopwatch stands on its fold-out strut, its face to the front of the bench, where the
// student reads it: the plan is its footprint (10 thick along x, 46 wide along y).
const WATCH = { x: -132, y: 44, w: 10, d: 46, r: 0 };
const WATCH_H = 58;
const WATCH_YC = WATCH.y + WATCH.d / 2;
const WATCH_FRONT = WATCH.x + WATCH.w;
// The metre rule stands upright behind the thread, its zero level with the pivot, held by a
// second boss and clamp lower on the rod.
const RULE = { x: 18, y: -9, t: 3, w: 15, top: CORK.z0, len: 500 };
const RULE_Z = 110;

// The lengths the lab can set (packages/experiments, LENGTHS): the drawing must fit the longest.
const L_MAX = 1.0;
const SWING_MAX = (8 * Math.PI) / 180;

const W = 520;
const FIT = [
  ...k.boxCorners(TOP, FLOOR, 0),
  [ROD[0], 0, ROD_TOP + 4],
  [PIVOT[0], -L_MAX * PER_M * Math.sin(SWING_MAX) - BOB_R, PIVOT[2] - L_MAX * PER_M - BOB_R],
  [RULE.x, RULE.y, RULE.top - RULE.len - 4],
  [PIVOT[0], L_MAX * PER_M * Math.sin(SWING_MAX) + BOB_R, PIVOT[2] - L_MAX * PER_M - BOB_R],
  [JAW.x1 + 4, 0, ARM_Z],
];
const CAMERA = { pad: 16, azimuth: 52, elevation: 26 };
const H = (() => {
  const trial = k.fitProjection(FIT, W, 2000, CAMERA);
  const ys = FIT.map((p) => k.iso(p, trial)[1]);
  return Math.ceil(Math.max(...ys) - Math.min(...ys) + 2 * CAMERA.pad);
})();
const P = k.fitProjection(FIT, W, H, CAMERA);
const B = benchWith(P);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const Dots = (points, style) => k.dotsSvg(points, style);
const ALONG = (o, a) => G.frameAlong(o, a);
/** A soft contact shadow on the surface a part stands on (the kit's halo, blurred by its CSS). */
const shadow = (plan, z, blur = 0) =>
  `<path class="iso-halo" d="${k.haloOf(plan, z, 0.1, P)}"${blur ? ` style="filter:blur(${blur}px)"` : ""}/>`;

// ---------- recorder ----------
// ---------- taken apart: each assembly's way out, in the order they leave ----------
// As the set-up comes apart: the stopwatch slides aside on the bench; the cork, thread and bob rise
// out of the clamp's jaws; then the stand (the rod with its boss heads, the clamp and the rule)
// lifts out of the base's socket. The base and the bench stay. Staggered, so each is clear of the
// next before it moves. (A boss slid along the rod would interlock with it in depth: the rod passes
// through its bore. The kit's audit cannot order that, so the bosses stay on the rod.)
const PIECE = {
  watch: "watch",
  cork: "hang",
  thread: "hang",
  bob: "hang",
  rod: "lift",
  clamp: "lift",
  rule: "lift",
};
const MOVES = {
  watch: [55, 0, 0],
  hang: [0, 0, 95],
  lift: [0, 0, 50],
};
const ORDER = ["watch", "hang", "lift"];
const STAGGER = 0.12;
const R = A.recorder(P, { order: ORDER, spring: { stagger: 0.035 } });
const pieceOf = (part) => PIECE[part] ?? "stand";
const moveOf = (part) => MOVES[pieceOf(part)] ?? [0, 0, 0];
/** Every item belongs to one part of the assembly (or the bench), so the app draws only the parts on it. */
function put(part, name, ref, svg, shapes, { bias = 0 } = {}) {
  return R.put({
    name,
    at: ref,
    bias,
    svg,
    shapes: shapes.map(R.solid),
    part,
    piece: pieceOf(part),
    move: moveOf(part),
  });
}
function slab(
  part,
  name,
  plan,
  z,
  h,
  style,
  {
    steps = 3,
    bevel = 0.5,
    extra = "",
    inner = "",
    bias = 0,
    ground = false,
    bore = 0,
    under = "",
  } = {},
) {
  // A boss head is bored for the rod: recorded as a ring round its axis, so the rod may pass
  // through it, and it may slide along the rod when the stand is taken apart.
  const shape = bore
    ? A.ring(
        G.frameAlong([plan.x + plan.w / 2, plan.y + plan.d / 2, 0], [0, 0, 1]),
        z,
        z + h,
        bore,
        Math.hypot(plan.w, plan.d) / 2,
        { name },
      )
    : A.slab(plan, z, h, { name, ground }, steps);
  const svg = under + S(k.slabOf(plan, z, h, P, steps, bevel), { ...style, inner }) + extra;
  return put(part, name, [plan.x + plan.w / 2, plan.y + plan.d / 2, z + h / 2], svg, [shape], {
    bias,
  });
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
  { steps = 28, bevel = 0, extra = "", bias = 0 } = {},
) {
  const shape = A.cylinder(cx, cy, r, z, h, { name });
  return put(
    part,
    name,
    [cx, cy, z + h / 2],
    S(k.cylinder(cx, cy, r, z, h, P, steps, bevel), style) + extra,
    [shape],
    { bias },
  );
}
function disc(part, name, F, s0, s1, r, style, { extra = "", bias = 0, inner = "" } = {}) {
  const shape = A.disc(F, s0, s1, r, { name });
  return put(
    part,
    name,
    G.pointOf(F, (s0 + s1) / 2, 0, 0),
    S(G.disc(s0, s1, r, F, P), { ...style, inner }) + extra,
    [shape],
    { bias },
  );
}
function turned(part, name, F, profile, style, { extra = "", bias = 0 } = {}) {
  const shape = A.solid(F, profile, { name });
  const mid = (profile[0][0] + profile[profile.length - 1][0]) / 2;
  return put(
    part,
    name,
    G.pointOf(F, mid, 0, 0),
    S(G.solidOf(profile, F, P), style) + extra,
    [shape],
    { bias },
  );
}

// ---------- the bench (always there) ----------
const bench = [];
{
  // Legs first: they stand on the floor, far below, and the worktop covers their tops.
  for (const [x, y] of LEGS) {
    const plan = { x, y, w: LEG, d: LEG, r: 1 };
    slab(
      "bench",
      "stand.leg",
      plan,
      FLOOR,
      APRON_Z - FLOOR,
      { tone: "lo" },
      {
        bevel: 0,
        ground: true,
        inner: Ln(k.sideSeam(plan, FLOOR + 10, P, 3), { tone: "faint" }),
        extra: B.side(plan, FLOOR, APRON_Z, { along: "z", seed: 3 + x + y, gap: 6.5 }),
        under: shadow(k.insetPlan(plan, -5), FLOOR, 6),
      },
    );
  }
  // The apron rail under the worktop, with its screws.
  const apronFace = APRON.x + APRON.w;
  const screws = [-200, -100, 0, 100, 200].map((y) =>
    at([apronFace, y, (APRON_Z - TOP_H) / 2 - 10]),
  );
  slab(
    "bench",
    "stand.apron",
    APRON,
    APRON_Z,
    -TOP_H - APRON_Z,
    { tone: "lo" },
    {
      bevel: 0,
      ground: true,
      extra:
        B.side(APRON, APRON_Z, -TOP_H, { along: "y", seed: 17, gap: 6, ends: false }) +
        Dots(screws, { size: 0.45, tone: "lo" }),
    },
  );
  // The worktop: hardwood, its grain along the bench, a rounded front edge.
  const seams = [-46, -112, -170];
  const planks = seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join("");
  const edge = k.sideSeam(TOP, -5, P, 3);
  slab(
    "bench",
    "stand.top",
    TOP,
    -TOP_H,
    TOP_H,
    { tone: "lo" },
    {
      bevel: 1,
      ground: true,
      inner: Ln(edge, { tone: "faint" }),
      // The stand's weight, sitting on the bench: its base, its rod, and the stopwatch.
      extra:
        B.side(TOP, -TOP_H, 0, { along: "y", seed: 19 }) +
        B.wood(TOP, 0, { along: "y", seams, seed: 11 }) +
        Ln(planks, { tone: "faint" }) +
        B.shade("base", BASE, 0, BASE_H + 5, TOP) +
        B.shadeRound("rod", ROD[0], ROD[1], ROD_R, 0, ROD_TOP, TOP, { touch: 0 }) +
        B.shade("watch", WATCH, 0, WATCH_H, TOP),
    },
  );
}

// ---------- the retort stand ----------
{
  // Base: a heavy cast-iron plate on four felt pads, with a raised rib round its top and the socket.
  for (const [x, y] of k.corners(BASE, 10))
    cyl("base", "base.pad", x, y, 4.5, 0, 1.2, { tone: "lo" }, { steps: 18 });
  const rim = k.insetPlan(BASE, 5);
  slab(
    "base",
    "base.plate",
    BASE,
    1.2,
    BASE_H - 1.2,
    { tone: "mid" },
    {
      steps: 6,
      bevel: 0.8,
      inner: Ln(k.sideSeam(BASE, 3.6, P, 6), { tone: "faint" }),
      extra:
        Ln(k.planOutline(rim, BASE_H, P, 6), { tone: "lo" }) +
        Ln(k.planOutline(k.insetPlan(BASE, 8), BASE_H, P, 6), { tone: "faint" }),
    },
  );
  // A small maker's plate cast into the top, far from the rod.
  const plate = { x: BASE.x + 14, y: -9, w: 30, d: 18, r: 1 };
  slab(
    "base",
    "base.label",
    plate,
    BASE_H,
    0.6,
    { tone: "mid" },
    {
      bevel: 0,
      extra:
        Ln(
          [-4, 0, 4]
            .map((dy) =>
              k.lineOnTop(
                [plate.x + 5, dy],
                [plate.x + plate.w - 5 - (dy === 4 ? 8 : 0), dy],
                BASE_H + 0.6,
                P,
              ),
            )
            .join(""),
          { tone: "lo", free: true },
        ) +
        Dots(
          k.corners(plate, 2).map(([x, y]) => at([x, y, BASE_H + 0.6])),
          { size: 0.35, tone: "lo" },
        ),
    },
  );
  // The socket boss the rod screws into, and its grub screw.
  const boss = [ROD[0], ROD[1]];
  cyl(
    "base",
    "base.socket",
    boss[0],
    boss[1],
    11,
    BASE_H,
    9,
    { tone: "mid" },
    {
      steps: 40,
      bevel: 0.6,
      extra: Ln(k.sideArc(boss[0], boss[1], 11, BASE_H + 4, P, 28), { tone: "faint" }),
    },
  );
  const grub = ALONG([boss[0], boss[1] + 11, BASE_H + 4.5], [0, 1, 0]);
  disc(
    "base",
    "base.grub",
    grub,
    0,
    2.4,
    2.6,
    { tone: "mid" },
    { extra: Ln(G.circleOf(grub, 2.4, 1.1, P), { tone: "lo" }) },
  );
}
{
  // Rod: bright steel, threaded into the socket, a domed cap on top.
  const F = ALONG([ROD[0], ROD[1], 0], [0, 0, 1]);
  const below = BOSS_Z[0];
  turned(
    "rod",
    "rod.lower",
    F,
    [
      [BASE_H + 9, ROD_R],
      [RULE_Z - 9, ROD_R],
    ],
    { tone: "hi" },
    {
      extra: Ln([60].map((z) => G.arcOf(F, z, ROD_R, P)).join(""), { tone: "faint" }),
    },
  );
  turned(
    "rod",
    "rod.middle",
    F,
    [
      [RULE_Z + 9, ROD_R],
      [below, ROD_R],
    ],
    { tone: "hi" },
    {
      extra: Ln([200].map((z) => G.arcOf(F, z, ROD_R, P)).join(""), { tone: "faint" }),
    },
  );
  turned(
    "rod",
    "rod.upper",
    F,
    [
      [BOSS_Z[1], ROD_R],
      [ROD_TOP - 3, ROD_R],
      [ROD_TOP - 1, ROD_R - 1, 1],
      [ROD_TOP, ROD_R - 3, 1],
    ],
    { tone: "hi" },
  );
}
{
  // Boss head: a block round the rod, the arm through it, two knurled thumbscrews.
  const h = BOSS_Z[1] - BOSS_Z[0];
  slab(
    "clamp",
    "clamp.boss",
    BOSS,
    BOSS_Z[0],
    h,
    { tone: "mid" },
    {
      bevel: 0.6,
      inner: Ln(k.sideSeam(BOSS, ARM_Z, P, 3), { tone: "faint" }),
      extra: Ln(k.ring(ROD[0], ROD[1], ROD_R + 1, BOSS_Z[1], P, 32), { tone: "lo" }),
    },
  );
  for (const [z, name] of [
    [BOSS_Z[0] + 5, "clamp.screw-rod"],
    [BOSS_Z[1] - 5, "clamp.screw-arm"],
  ]) {
    const F = ALONG([ROD[0] - 4, BOSS.y + BOSS.d, z], [0, 1, 0]);
    disc("clamp", `${name}.stem`, F, 0, 6, 1.8, { tone: "mid" });
    disc(
      "clamp",
      `${name}.knob`,
      F,
      6,
      11,
      4.6,
      { tone: "mid" },
      {
        extra: Ln(G.ribsOf(F, 6, 11, 4.6, 22, P, { seams: true }), { tone: "lo" }),
      },
    );
  }
  // Arm: a round bar from the boss out past the bench edge to the clamp's yoke.
  const arm = ALONG([BOSS.x + BOSS.w, 0, ARM_Z], [1, 0, 0]);
  turned(
    "clamp",
    "clamp.arm",
    arm,
    [
      [0, ARM_R],
      [ARM_END - BOSS.x - BOSS.w, ARM_R],
    ],
    { tone: "mid" },
    {
      extra: Ln(G.arcOf(arm, 30, ARM_R, P), { tone: "faint" }),
    },
  );
  // Yoke and two jaws, lined with cork pads, closed by a wing screw.
  const yoke = { x: JAW.x0, y: -12, w: 6, d: 24, r: 1 };
  slab("clamp", "clamp.yoke", yoke, JAW.z0, JAW.z1 - JAW.z0, { tone: "mid" }, { bevel: 0.4 });
  const back = { x: JAW.x0 + 6, y: -12, w: JAW.x1 - JAW.x0 - 6, d: JAW.t, r: 1 };
  slab("clamp", "clamp.jaw-back", back, JAW.z0, JAW.z1 - JAW.z0, { tone: "mid" }, { bevel: 0.4 });
}
{
  // The split cork: two halves gripping the thread between them, so the pivot cannot move.
  const F = ALONG([CORK.x, 0, 0], [0, 0, 1]);
  const half = (y0, y1, name) => {
    const plan = { x: CORK.x - CORK.r, y: y0, w: 2 * CORK.r, d: y1 - y0, r: 0 };
    void plan;
    return name;
  };
  void half;
  // Tapered, as a cork is; where the jaws grip it, it is pressed to their faces.
  const profile = [
    [CORK.z0, CORK.r + 0.2],
    [JAW.z0, CORK.r + 1],
    [CORK.z1, CORK.r + 1],
  ];
  const split = k.segment(
    [CORK.x + CORK.r - 0.4, 0, CORK.z0 + 0.3],
    [CORK.x + CORK.r + 0.5, 0, CORK.z1],
    P,
  );
  const pores = [
    [CORK.x + 3, 3.6, CORK.z0 + 6],
    [CORK.x + 4.8, -2, CORK.z0 + 12],
    [CORK.x + 2, 4.6, CORK.z1 - 6],
    [CORK.x + 5.2, 1.6, CORK.z1 - 11],
  ].map(at);
  turned(
    "cork",
    "cork.body",
    F,
    profile,
    { tone: "hi", className: "pa-cork" },
    {
      extra:
        Ln(split, { tone: "mid" }) +
        Ln(k.lineOnTop([CORK.x - CORK.r - 0.6, 0], [CORK.x + CORK.r + 0.6, 0], CORK.z1, P), {
          tone: "mid",
        }) +
        Dots(pores, { size: 0.4, tone: "lo" }),
    },
  );
}
{
  // The near jaw and the wing screw that closes the clamp, in front of the cork.
  const front = { x: JAW.x0 + 6, y: 12 - JAW.t, w: JAW.x1 - JAW.x0 - 6, d: JAW.t, r: 1 };
  slab("clamp", "clamp.jaw-front", front, JAW.z0, JAW.z1 - JAW.z0, { tone: "mid" }, { bevel: 0.4 });
  const F = ALONG([JAW.x1 - 5, 12, ARM_Z], [0, 1, 0]);
  disc("clamp", "clamp.wing.stem", F, 0, 7, 1.6, { tone: "mid" });
  disc("clamp", "clamp.wing.nut", F, 7, 10, 3.6, { tone: "mid" });
  const wing = G.frameOf([JAW.x1 - 5, 22, ARM_Z], [0, 1, 0], [0, 0, 1], [1, 0, 0]);
  const blade = [
    [-1.6, -9],
    [1.6, -9],
    [1.6, 9],
    [-1.6, 9],
  ];
  put("clamp", "clamp.wing", wing.o, S(G.prismOf(wing, blade, 0, 2, P), { tone: "mid" }), [
    A.prism(wing, blade, 0, 2, { name: "clamp.wing" }),
  ]);
}

// The thread and the bob are drawn by the app (they move); the build reserves their places in
// the painter's order with their rest shapes, so the audit sees them.
const REST_L = 0.8;
const restBob = [PIVOT[0], 0, PIVOT[2] - REST_L * PER_M];
R.put({
  name: "thread",
  at: G.lerp3(PIVOT, restBob, 0.5),
  svg: "",
  slot: "thread",
  part: "thread",
  piece: pieceOf("thread"),
  move: moveOf("thread"),
  shapes: [
    R.solid(
      A.tube([PIVOT, [restBob[0], restBob[1], restBob[2] + BOB_R]], 0.3, {
        name: "thread",
        owner: "thread",
      }),
    ),
  ],
});
R.put({
  name: "bob",
  at: restBob,
  svg: "",
  slot: "bob",
  part: "bob",
  piece: pieceOf("bob"),
  move: moveOf("bob"),
  shapes: [R.solid(A.ball(restBob, BOB_R, { name: "bob" }))],
});

// ---------- on the bench: the metre rule and the stopwatch ----------
{
  // The rule's clamp: a second boss on the rod, a short arm out past the edge, a small jaw.
  const boss = { x: ROD[0] - 9, y: -9, w: 18, d: 18, r: 2 };
  slab(
    "rule",
    "rule.boss",
    boss,
    RULE_Z - 9,
    18,
    { tone: "mid" },
    {
      bevel: 0.5,
      extra: Ln(k.ring(ROD[0], ROD[1], ROD_R + 1, RULE_Z + 9, P, 32), { tone: "lo" }),
    },
  );
  const knobF = ALONG([ROD[0] - 3, boss.y + boss.d, RULE_Z], [0, 1, 0]);
  disc("rule", "rule.screw.stem", knobF, 0, 5, 1.6, { tone: "mid" });
  disc(
    "rule",
    "rule.screw.knob",
    knobF,
    5,
    9,
    4,
    { tone: "mid" },
    { extra: Ln(G.ribsOf(knobF, 5, 9, 4, 18, P, { seams: true }), { tone: "lo" }) },
  );
  const arm = ALONG([boss.x + boss.w, 0, RULE_Z], [1, 0, 0]);
  turned(
    "rule",
    "rule.arm",
    arm,
    [
      [0, 3],
      [RULE.x - 4 - boss.x - boss.w, 3],
    ],
    { tone: "mid" },
  );
  // The jaw: a back plate, a bridge beside the rule and a front lip over its edge, screwed shut.
  const back = { x: RULE.x - 4, y: RULE.y - 3, w: 4, d: RULE.w + 6, r: 0.6 };
  slab("rule", "rule.jaw-back", back, RULE_Z - 7, 14, { tone: "mid" }, { bevel: 0.4 });
  const bridge = { x: RULE.x, y: RULE.y - 3, w: RULE.t, d: 3, r: 0 };
  slab("rule", "rule.jaw-bridge", bridge, RULE_Z - 7, 14, { tone: "mid" }, { bevel: 0 });
  const lip = { x: RULE.x + RULE.t, y: RULE.y - 3, w: 3, d: 7, r: 0.6 };
  const screw = ALONG([lip.x + lip.w, RULE.y + 1, RULE_Z], [1, 0, 0]);
  slab("rule", "rule.jaw-lip", lip, RULE_Z - 7, 14, { tone: "mid" }, { bevel: 0.4 });
  disc(
    "rule",
    "rule.jaw-screw",
    screw,
    0,
    1.6,
    2.2,
    { tone: "mid" },
    { extra: Ln(G.circleOf(screw, 1.6, 1, P), { tone: "lo" }) },
  );
}
{
  // The rule: boxwood, its face toward the thread, a centimetre scale with millimetre ticks.
  const face = RULE.x + RULE.t;
  const z0 = RULE.top - RULE.len;
  const plan = { x: RULE.x, y: RULE.y, w: RULE.t, d: RULE.w, r: 0.3 };
  const ticks = [];
  const majors = [];
  for (let mm = 0; mm <= 1000; mm += 2) {
    const z = RULE.top - mm / 2;
    const long = mm % 100 === 0 ? 7 : mm % 50 === 0 ? 5 : 3;
    if (mm % 10 !== 0) continue;
    (mm % 100 === 0 ? majors : ticks).push(
      k.segment([face, RULE.y, z], [face, RULE.y + long, z], P),
    );
  }
  const numbers = [10, 20, 30, 40, 50, 60, 70, 80, 90]
    .map((cm) =>
      k.faceTextSvg(
        k.sideMatrix([face, RULE.y + 8.6], RULE.top - cm * 5 + 1.6, P, "right"),
        String(cm),
        { size: 3.4, tone: "mid" },
      ),
    )
    .join("");
  slab(
    "rule",
    "rule.body",
    plan,
    z0,
    RULE.len,
    { tone: "hi", className: "pa-wood" },
    {
      bevel: 0,
      steps: 2,
      // Printed marks: each starts on the rule's edge and stops on the face.
      extra:
        Ln(ticks.join(""), { tone: "lo", free: "end" }) +
        Ln(majors.join(""), { tone: "mid", free: "end" }) +
        numbers,
    },
  );
}
{
  // A digital stopwatch standing on its strut: a moulded case with rounded shoulders, a recessed
  // display on the face, three buttons on top and a fold-out strut behind. The digits are written
  // by the app, on the face.
  const rounded = (u0, u1, v0, v1, rb, rt, steps = 6) => {
    const arc = (cu, cv, r, a0, a1) =>
      Array.from({ length: steps + 1 }, (_, i) => {
        const a = a0 + ((a1 - a0) * i) / steps;
        return [cu + r * Math.cos(a), cv + r * Math.sin(a)];
      });
    return [
      ...arc(u0 + rb, v0 + rb, rb, Math.PI, 1.5 * Math.PI),
      ...arc(u1 - rb, v0 + rb, rb, 1.5 * Math.PI, 2 * Math.PI),
      ...arc(u1 - rt, v1 - rt, rt, 0, 0.5 * Math.PI),
      ...arc(u0 + rt, v1 - rt, rt, 0.5 * Math.PI, Math.PI),
    ];
  };
  const half = WATCH.d / 2;
  const caseF = G.frameOf([WATCH.x, WATCH_YC, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const casePoly = rounded(-half, half, 0, WATCH_H, 4, 12);
  const faceF = G.frameOf([WATCH_FRONT, WATCH_YC, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const lcdPoly = rounded(-14, 14, 30, 47, 1.5, 1.5, 3);
  const bezelPoly = rounded(-17.5, 17.5, 26.5, 50.5, 3, 3, 4);
  const onFace = (poly, lift = 0) =>
    "M" +
    poly
      .map(([u, v]) =>
        at([WATCH_FRONT + lift, WATCH_YC + u, v])
          .map((n) => n.toFixed(2))
          .join(" "),
      )
      .join("L") +
    "Z";
  const caseSvg = S(G.prismOf(caseF, casePoly, 0, WATCH.w, P), { tone: "mid" });
  const extra =
    Ln(onFace(bezelPoly), { tone: "lo" }) +
    S(G.prismOf(faceF, lcdPoly, 0, 0.6, P), { tone: "hi", className: "pa-lcd", flat: true }) +
    Ln(onFace(rounded(-15.4, 15.4, 28.6, 48.4, 2, 2, 3), 0.6), { tone: "mid" }) +
    // Three labels under the display (start, lap, reset), as printed rule lines.
    Ln(
      [-11, 0, 11]
        .map(
          (u) =>
            k.pathOf?.([
              at([WATCH_FRONT, WATCH_YC + u - 3.5, 18]),
              at([WATCH_FRONT, WATCH_YC + u + 3.5, 18]),
            ]) ??
            `M${at([WATCH_FRONT, WATCH_YC + u - 3.5, 18]).join(" ")}L${at([WATCH_FRONT, WATCH_YC + u + 3.5, 18]).join(" ")}`,
        )
        .join(""),
      { tone: "faint", free: true },
    );
  put("watch", "watch.case", [WATCH.x + WATCH.w / 2, WATCH_YC, WATCH_H / 2], caseSvg + extra, [
    A.prism(caseF, casePoly, 0, WATCH.w, { name: "watch.case" }),
  ]);
  // The fold-out strut behind the case, from its back down to the bench.
  const strutF = G.frameOf([0, WATCH_YC, 0], [0, 1, 0], [-1, 0, 0], [0, 0, 1]);
  const back = -WATCH.x;
  const strutPoly = [
    [back, 34],
    [back, 28],
    [back + 22, 0],
    [back + 27, 0],
  ];
  put(
    "watch",
    "watch.strut",
    [WATCH.x - 12, WATCH_YC, 16],
    S(G.prismOf(strutF, strutPoly, -7, 7, P), { tone: "lo" }),
    [A.prism(strutF, strutPoly, -7, 7, { name: "watch.strut" })],
    { bias: -1 },
  );
  // Buttons on top: start/stop in the middle, lap and reset beside it.
  // All three on the flat of the top, inside its rounded shoulders.
  [
    [WATCH_YC - 7.6, 2.8],
    [WATCH_YC, 3.6],
    [WATCH_YC + 7.6, 2.8],
  ].forEach(([y, r], i) => {
    const F = ALONG([WATCH.x + WATCH.w / 2, y, WATCH_H], [0, 0, 1]);
    disc(
      "watch",
      `watch.button-${i}`,
      F,
      0,
      3.4,
      r,
      { tone: "mid" },
      { extra: Ln(G.circleOf(F, 3.4, r - 1, P), { tone: "faint" }) },
    );
  });
}

// ---------- settle, then write the items ----------
A.settle(R, P);
R.items.sort((a, b) => a.key - b.key);

const round = (v) => Math.round(v * 100) / 100;
const pt = (p) => at(p).map(round);
const vec = (d) => k.axisVector(P, d).map((v) => round(v * 1000) / 1000);
const WATCH_LCD = { at: [WATCH_FRONT + 0.65, WATCH_YC], z: 38.5 };

/** Where things are in the drawing, for the app: slots, letters, the pivot, the stopwatch's face. */
const anchors = {
  pivot: pt(PIVOT),
  armTie: pt(ARM_TIE),
  bench: pt([BASE.x + BASE.w / 2, 0, 0]),
  "base-socket": pt([ROD[0], ROD[1], BASE_H + 9]),
  rod: pt([ROD[0], 0, ARM_Z]),
  "clamp-jaw": pt([CORK.x, 0, ARM_Z]),
  cork: pt([CORK.x, 0, CORK.z0 + 4]),
  "clamp-arm": pt([ARM_TIE[0], 0, ARM_Z]),
  "bench-corner": pt([WATCH_FRONT, WATCH_YC, WATCH_H]),
  rule: pt([RULE.x + RULE.t, 0, RULE.top]),
  benchEdge: pt([0, 0, 0]),
};
const letters = {
  base: pt([BASE.x + BASE.w - 4, BASE.y + BASE.d + 10, BASE_H]),
  rod: pt([ROD[0], ROD_R + 4, 150]),
  clamp: pt([BOSS.x + 6, BOSS.y + BOSS.d + 14, BOSS_Z[1] + 8]),
  cork: pt([CORK.x + 12, 14, CORK.z1 + 4]),
  watch: pt([WATCH_FRONT + 8, WATCH.y + WATCH.d + 10, WATCH_H / 2]),
  rule: pt([RULE.x + RULE.t, RULE.y - 8, RULE.top - 300]),
};

// Where the rule's boss or the clamp's boss is not on the rod yet, the rod runs on through: a
// filler drawn in the boss's place, only while that part is off.
const RODF = ALONG([ROD[0], ROD[1], 0], [0, 0, 1]);
const fillers = {
  "rule.boss": {
    part: "rod",
    unless: "rule",
    svg: S(
      G.solidOf(
        [
          [RULE_Z - 9.2, ROD_R],
          [RULE_Z + 9.2, ROD_R],
        ],
        RODF,
        P,
      ),
      { tone: "hi" },
    ),
  },
  "clamp.boss": {
    part: "rod",
    unless: "clamp",
    svg: S(
      G.solidOf(
        [
          [BOSS_Z[0] - 0.2, ROD_R],
          [BOSS_Z[1] + 0.2, ROD_R],
        ],
        RODF,
        P,
      ),
      { tone: "hi" },
    ),
  },
};
const items = R.items.flatMap((item) => [
  ...(fillers[item.name] ? [{ ...fillers[item.name], key: round(item.key - 0.001) }] : []),
  {
    part: item.part,
    ...(item.slot ? { slot: item.slot } : {}),
    key: round(item.key),
    svg: item.svg,
  },
]);
// Each part's box on screen, from the paths it draws: the part cards zoom to it.
const boxes = {};
for (const item of R.items) {
  if (!item.svg) continue;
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
// Each assembly's way out on screen, and how much nearer it comes (its depth lift), for the app.
const V = A.cameraBasis(P).V;
const apartOut = Object.fromEntries(
  ORDER.map((piece) => [piece, { by: vec(MOVES[piece]), lift: round(G.dot3(MOVES[piece], V)) }]),
);
const lcdMatrix = k.sideMatrix(WATCH_LCD.at, WATCH_LCD.z, P, "right");

const ts = `// Generated by packages/apparatus/figures/pendulum/build.mjs from the Anatomy kit. Do not edit:
// change build.mjs and run it again (\`node build.mjs --audit\` must pass).

/** One drawn item, in painter's order. \`slot\` marks where the app draws a moving part. */
export interface PendulumArtItem {
  part: "bench" | "base" | "rod" | "clamp" | "cork" | "thread" | "bob" | "watch" | "rule";
  slot?: "thread" | "bob";
  /** Its painter's key at rest: larger is drawn later. Taken apart, it grows by its lift. */
  key: number;
  /** Drawn only while this part is off the bench (the rod running on where a boss will sit). */
  unless?: "rule" | "clamp";
  svg: string;
}

export const PENDULUM_ART = {
  width: ${W},
  height: ${H},
  /** Screen units per metre along each world axis (y is along the bench edge, z up). */
  perMetre: { x: ${JSON.stringify(vec([PER_M, 0, 0]))}, y: ${JSON.stringify(vec([0, PER_M, 0]))}, z: ${JSON.stringify(vec([0, 0, PER_M]))} },
  bobRadius: ${round(BOB_R * k.cameraOf(P).k)},
  anchors: ${JSON.stringify(anchors)} as Record<string, [number, number]>,
  letters: ${JSON.stringify(letters)} as Record<string, [number, number]>,
  /** Each part's box in the drawing [x0, y0, x1, y1], for close-ups. */
  boxes: ${JSON.stringify(boxes)} as Record<string, [number, number, number, number]>,
  /**
   * Taken apart: the assemblies in the order they leave, the stagger between them, which assembly
   * each part rides with, and each one's way out on screen (by) and depth lift. Parts with no
   * assembly stay (the base, the bench).
   */
  apart: {
    order: ${JSON.stringify(ORDER)},
    stagger: ${STAGGER},
    pieces: ${JSON.stringify(PIECE)} as Record<string, string>,
    out: ${JSON.stringify(apartOut)} as Record<string, { by: [number, number]; lift: number }>,
  },
  /** The stopwatch's display: a transform that lays text on it. */
  lcd: ${JSON.stringify(lcdMatrix)},
  items: ${JSON.stringify(items)} as PendulumArtItem[],
} as const;
`;
writeFileSync(join(HERE, "..", "..", "src", "pendulum-art.ts"), ts);

// A page to look at: the figure at rest, the bob hanging at 0.8 m.
const restScreen = pt(restBob);
const bobPaths = G.sphereOf(restBob, BOB_R, P);
const body = R.items
  .map((item) => {
    if (item.slot === "thread")
      return `<g class="it" data-name="thread">${Ln(k.pathOf([at(PIVOT), [restScreen[0], restScreen[1] - BOB_R * k.cameraOf(P).k]]), { tone: "hi" })}</g>`;
    if (item.slot === "bob")
      return `<g class="it pa-bob" data-name="bob">${S(bobPaths, { tone: "hi", lit: true })}</g>`;
    return `<g class="it" data-name="${item.name}">${item.svg}</g>`;
  })
  .join("");
const lcdText = `<text class="pa-lcd-text" transform="${lcdMatrix}" font-size="9" text-anchor="middle" dominant-baseline="central">17.94</text>`;
const CSS = `.pa-wood .iso-top{fill:#d9c48f}.pa-wood .iso-shade{fill:#a68f5c}.pa-cork .iso-shade,.pa-cork .iso-top{fill:#a8784a}.pa-lcd .iso-top,.pa-lcd .iso-fill{fill:#b8c4a8}.pa-lcd-text{font-family:ui-monospace,monospace;fill:#1d231a}.pa-bob .iso-shade,.pa-bob .iso-top{fill:#f0482a}`;
const svg = k.figureSvg({
  width: W,
  height: H,
  label: "A simple pendulum at the edge of a laboratory bench.",
  body: [body, lcdText],
});
const page = k.pageHtml({
  title: "Simple pendulum",
  theme: THEME,
  body: `<style>${CSS}</style>${k.plateHtml({ fig: "Fig 1", title: "Simple pendulum", hint: "", readout: "l = 0.800 m", body: `<div class="iso-stage">${svg}</div>` })}`,
  width: W + 60,
});
writeFileSync(join(HERE, THEME === "light" ? "pendulum-light.html" : "pendulum.html"), page);
console.log(
  "wrote",
  THEME === "light" ? "pendulum-light.html" : "pendulum.html",
  `${(ts.length / 1024).toFixed(0)} KB art`,
  `${R.items.length} items`,
  `${R.solids.length} solids`,
);

A.auditOrExit(R, P, {});
