// A load on a spring, drawn with the Anatomy kit (../../kit): a retort stand with a clamp arm, a
// boxwood rule standing beside it with its zero at the top, and a hanger that carries up to seven
// 50 g slotted masses, with a pointer that reads the rule.
//
//   node build.mjs --module   writes ../../src/mass-on-a-spring/art.ts
//   bun page.ts               mass-on-a-spring-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed"
//
// The figure does no physics. The app (src/mass-on-a-spring/live.tsx) draws the spring at the length
// packages/physics gives it, moves the hanger with it and shows the masses that are on.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as A from "../../kit/audit.mjs";
import { benchWith } from "../bench.mjs";
import { compactSvg } from "../compact-svg.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

// ---------- world: 1 unit = 1 mm, z up; x and y toward the viewer ----------
const TOP = { x: -120, y: -120, w: 260, d: 240, r: 3 };
const TOP_H = 20;
const BASE = { x: -78, y: -62, w: 160, d: 140, r: 8 };
const BASE_H = 14;
const ROD = [-46, 0];
const ROD_R = 6;
const ROD_TOP = 604;
const HANG = [36, 0]; // the spring's line
const ARM_Z = 578;
const HOOK_Z = 566; // where the spring's top loop hangs
const RULE = { x: 14, y: 44, w: 5, d: 26, z0: BASE_H, z1: 574 };
const EYE_Z = 300; // the hanger's eye as drawn; the app moves it
const STEM = 80;
const DISC = { r: 19, base: 6, h: 7, n: 7 };
// What slows the load, when it is chosen: a tall aluminium strip on a foot, and a small magnet on the
// hanger that passes `gap` in front of it. The app slides the strip back for the weaker drag.
const STRIP = { x: HANG[0] - 11, y: -36, w: 22, d: 4, r: 0.4, top: 506 };
const MAGNET = { d: 7, h: 12, gap: 3 };
/** An unmarked can on the hanger, as tall as so many slotted masses. */
const CAN = { r: 17, discs: 5 };

const WIDTH = 460;
const HEIGHT = 760;
const FIT = [
  ...k.boxCorners(TOP, -TOP_H, 0),
  [ROD[0], ROD[1], ROD_TOP + 6],
  [RULE.x, RULE.y + RULE.d, RULE.z1],
];
const P = k.fitProjection(FIT, WIDTH, HEIGHT, { pad: 12, azimuth: 42, elevation: 20 });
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
/** A turned part on any axis. */
function turned(part, name, F, profile, material, { steps = 22, tone = "mid" } = {}) {
  const mid = (profile[0][0] + profile.at(-1)[0]) / 2;
  put(
    part,
    name,
    G.pointOf(F, mid, 0, 0),
    M(material, S(G.solidOf(profile, F, P, { steps }), { tone })),
    [A.solid(F, profile, { name })],
  );
}

// ---------- the worktop and the stand ----------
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
    material: "bench-wood",
    inner: Ln(k.sideSeam(TOP, -5, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -TOP_H, 0, { along: "y", seed: 21 }) +
      B.wood(TOP, 0, { along: "y", seams: [-34, 52], seed: 23, gap: 5 }) +
      Ln([-34, 52].map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      B.shade("stand", BASE, 0, 60, TOP),
  },
);
slab(
  "stand",
  "stand.base",
  BASE,
  0,
  BASE_H,
  { tone: "mid" },
  {
    bevel: 1.2,
    steps: 6,
    material: "cast-iron",
    inner: Ln(k.sideSeam(BASE, 4, P, 6), { tone: "faint" }),
    extra:
      Ln(k.planOutline(k.insetPlan(BASE, 7), BASE_H, P, 6), { tone: "faint" }) +
      B.shadeRound("stand", ROD[0], ROD[1], 12, BASE_H, 60, BASE) +
      B.shade(
        "rule",
        { x: RULE.x - 4, y: RULE.y - 4, w: RULE.w + 8, d: RULE.d + 8, r: 1 },
        BASE_H,
        60,
        BASE,
      ),
  },
);
cyl(
  "stand",
  "stand.collar",
  ...ROD,
  12,
  BASE_H,
  12,
  { tone: "mid" },
  { steps: 32, material: "cast-iron" },
);
cyl(
  "stand",
  "stand.rod",
  ...ROD,
  ROD_R,
  BASE_H + 12,
  ARM_Z - 14 - BASE_H - 12,
  { tone: "hi" },
  { steps: 24, material: "chrome" },
);
// The boss: a block on the rod, a thumb screw at its side, and the arm it grips.
const boss = { x: ROD[0] - 13, y: ROD[1] - 12, w: 26, d: 24, r: 2 };
slab(
  "stand",
  "stand.boss",
  boss,
  ARM_Z - 14,
  28,
  { tone: "mid" },
  {
    bevel: 0.8,
    material: "aluminium",
    inner: Ln(k.sideSeam(boss, ARM_Z, P, 3), { tone: "faint" }),
  },
);
cyl(
  "stand",
  "stand.rod-top",
  ...ROD,
  ROD_R,
  ARM_Z + 14,
  ROD_TOP - ARM_Z - 14,
  { tone: "hi" },
  { steps: 24, material: "chrome" },
);
turned(
  "stand",
  "stand.screw",
  G.frameAlong([ROD[0], ROD[1] + 12, ARM_Z], [0, 1, 0]),
  [
    [0, 2.2],
    [5, 2.2],
    [5, 7],
    [12, 7],
  ],
  "black-plastic",
);
turned(
  "stand",
  "stand.arm",
  G.frameAlong([ROD[0] + 13, 0, ARM_Z], [1, 0, 0]),
  [
    [0, 4.4],
    [84, 4.4],
    [84, 5.6],
    [90, 5.6],
  ],
  "chrome",
  { tone: "hi" },
);
// The hook the spring hangs from: a collar on the arm and a short stem.
cyl(
  "stand",
  "stand.hook",
  HANG[0],
  HANG[1],
  2,
  HOOK_Z,
  ARM_Z - 4.4 - HOOK_Z,
  { tone: "hi" },
  { steps: 12, material: "steel" },
);

// ---------- the rule: boxwood, its zero at the top ----------
{
  const foot = { x: RULE.x - 4, y: RULE.y - 4, w: RULE.w + 8, d: RULE.d + 8, r: 1 };
  slab(
    "rule",
    "rule.foot",
    foot,
    BASE_H,
    16,
    { tone: "mid" },
    { bevel: 0.6, material: "black-iron" },
  );
  const face = RULE.x + RULE.w + 0.02;
  const [minor, major] = [[], []];
  const last = Math.floor((RULE.z1 - BASE_H - 20) / 10);
  for (let cm = 0; cm <= last; cm++) {
    const z = RULE.z1 - 4 - cm * 10;
    const long = cm % 10 === 0 ? 14 : cm % 5 === 0 ? 10 : 6;
    (cm % 10 === 0 ? major : minor).push(
      path3([
        [face, RULE.y, z],
        [face, RULE.y + long, z],
      ]),
    );
  }
  const numbers = Array.from({ length: Math.floor(last / 5) + 1 }, (_, i) => i * 5)
    .map((cm) =>
      k.faceTextSvg(
        planeMatrix([face, RULE.y + 24, RULE.z1 - 4 - cm * 10 - 3.4], [0, -1, 0], [0, 0, -1]),
        String(cm),
        { size: 9, tone: "mid", anchor: "start" },
      ),
    )
    .join("");
  slab(
    "rule",
    "rule.strip",
    { x: RULE.x, y: RULE.y, w: RULE.w, d: RULE.d, r: 0.4 },
    BASE_H + 16,
    RULE.z1 - BASE_H - 16,
    { tone: "hi", crease: "none" },
    {
      bevel: 0,
      steps: 2,
      material: "rule",
      extra:
        Ln(minor.join(""), { tone: "lo", free: "end" }) +
        Ln(major.join(""), { tone: "mid", free: "end" }) +
        numbers,
    },
  );
}

// ---------- the strip the magnet drags along ----------
{
  const foot = { x: STRIP.x - 5, y: STRIP.y - 10, w: STRIP.w + 10, d: STRIP.d + 14, r: 1.5 };
  slab(
    "brake",
    "brake.foot",
    foot,
    BASE_H,
    12,
    { tone: "mid" },
    {
      bevel: 0.8,
      material: "black-iron",
      inner: Ln(k.sideSeam(foot, BASE_H + 6, P, 3), { tone: "faint" }),
    },
  );
  slab(
    "brake",
    "brake.strip",
    { x: STRIP.x, y: STRIP.y, w: STRIP.w, d: STRIP.d, r: STRIP.r },
    BASE_H + 12,
    STRIP.top - BASE_H - 12,
    { tone: "hi", crease: "none" },
    { bevel: 0.4, steps: 2, material: "aluminium" },
  );
}

// ---------- the hanger, drawn with its eye at EYE_Z ----------
{
  const [x, y] = HANG;
  const floor = EYE_Z - STEM;
  // The eye: a small ring the spring's bottom loop goes through.
  turned(
    "hanger",
    "hanger.eye",
    G.frameAlong([x, y, EYE_Z - 5], [0, 0, 1]),
    [
      [0, 1.4],
      [1, 3, 1],
      [4, 3, 1],
      [5, 1.4],
    ],
    "steel",
    { tone: "hi", steps: 16 },
  );
  cyl(
    "hanger",
    "hanger.base",
    x,
    y,
    DISC.r,
    floor - DISC.base,
    DISC.base,
    { tone: "mid" },
    { steps: 48, material: "brass" },
  );
  const slot = (z) => {
    const out = [Math.cos(-0.5), Math.sin(-0.5)];
    const side = [-out[1] * 1.8, out[0] * 1.8];
    const reach = Math.sqrt(DISC.r ** 2 - 1.8 ** 2);
    return [1, -1]
      .map((s) =>
        k.lineOnTop(
          [x + s * side[0], y + s * side[1]],
          [x + out[0] * reach + s * side[0], y + out[1] * reach + s * side[1]],
          z,
          P,
        ),
      )
      .join("");
  };
  for (let i = 0; i < DISC.n; i++) {
    const z = floor + i * DISC.h;
    cyl(
      "hanger",
      `hanger.mass-${i + 1}`,
      x,
      y,
      DISC.r,
      z,
      DISC.h,
      { tone: "mid" },
      {
        steps: 48,
        material: "brass",
        disc: i + 1,
        extra:
          Ln(k.ring(x, y, DISC.r - 2.4, z + DISC.h, P, 48), { tone: "faint" }) +
          Ln(slot(z + DISC.h), { tone: "lo", free: true }),
      },
    );
  }
  const top = floor + DISC.n * DISC.h;
  cyl(
    "hanger",
    "hanger.stem",
    x,
    y,
    1.8,
    top,
    EYE_Z - 5 - top,
    { tone: "hi" },
    { steps: 12, material: "steel" },
  );
  // The pointer: a red arm fixed to the stem, reaching over the rule.
  const pz = EYE_Z - 12;
  const pointer = { x: x - 1.2, y: y + 1.8, w: 2.4, d: 50, r: 0.3 };
  slab(
    "hanger",
    "hanger.pointer",
    pointer,
    pz,
    1.8,
    { tone: "hi" },
    {
      bevel: 0,
      steps: 2,
      material: "red-plastic",
    },
  );
  // The magnet: a small block on an arm of its own, reaching back to the strip.
  const face = STRIP.y + STRIP.d + MAGNET.gap;
  const arm = { x: x - 1.2, y: face + MAGNET.d, w: 2.4, d: y - 1.8 - face - MAGNET.d, r: 0.3 };
  slab(
    "magnet",
    "magnet.arm",
    arm,
    pz,
    1.8,
    { tone: "hi" },
    { bevel: 0, steps: 2, material: "brass" },
  );
  slab(
    "magnet",
    "magnet.block",
    { x: x - 6, y: face, w: 12, d: MAGNET.d, r: 0.6 },
    pz + 0.9 - MAGNET.h / 2,
    MAGNET.h,
    { tone: "mid" },
    { bevel: 0.5, steps: 2, material: "steel" },
  );
}
// The spring is drawn by the app; here it is as it hangs, for the audit to hang the hanger from.
R.put({
  name: "spring",
  at: [...HANG, (EYE_Z + HOOK_Z) / 2],
  svg: "",
  part: "spring",
  piece: "spring",
  shapes: [R.solid(A.cylinder(...HANG, 1.2, EYE_Z, HOOK_Z - EYE_Z, { name: "spring" }))],
});

// ---------- settle, then write ----------
A.settle(R, P);
// The can stands where the slotted masses do, so it is recorded, and audited, on a hanger of its own.
const C = A.recorder(P, {});
{
  const [x, y] = HANG;
  const floor = EYE_Z - STEM;
  const high = CAN.discs * DISC.h;
  C.put({
    name: "can.base",
    at: [x, y, floor - DISC.base / 2],
    svg: "",
    part: "base",
    piece: "base",
    shapes: [
      C.solid(A.cylinder(x, y, DISC.r, floor - DISC.base, DISC.base, { name: "b", ground: true })),
    ],
  });
  const ring = (z, r = CAN.r) => k.ring(x, y, r, z, P, 48);
  C.put({
    name: "can.body",
    at: [x, y, floor + high / 2],
    part: "can",
    piece: "can",
    shapes: [C.solid(A.cylinder(x, y, CAN.r, floor, high, { name: "can" }))],
    svg: M(
      "black-plastic",
      S(k.cylinder(x, y, CAN.r, floor, high, P, 48), { tone: "mid" }) +
        Ln(ring(floor + high, CAN.r - 2.2) + ring(floor + high, CAN.r - 3.6), { tone: "lo" }),
    ),
  });
}
A.settle(C, P);
A.auditOrExit(C, P, { quiet: true });
R.items.sort((a, b) => a.key - b.key);
const group = (part) =>
  `<g class="ms-part" data-piece="${part}">` +
  R.items
    .filter((i) => i.part === part)
    .map((i) => `<g class="it"${i.disc ? ` data-disc="${i.disc}"` : ""}>${i.svg}</g>`)
    .join("") +
  `</g>`;
const LABEL =
  "A load on a spring. A retort stand holds a coiled steel spring from its arm. A hanger with slotted brass masses hangs from the spring, and a red pointer on it reads a boxwood rule that stands beside it with its zero at the top.";
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: LABEL,
  body: `<g class="ms-rig">${group("bench")}${group("stand")}${group("rule")}${group("brake")}<g data-rest></g><g class="ms-part" data-piece="spring" data-spring></g><g data-hanger>${group("magnet")}${group("hanger")}<g data-can>${C.items.map((i) => i.svg).join("")}</g><g data-stem></g></g><g data-forces></g></g>`,
  className: "ms-svg",
});
const layout = {
  P,
  width: WIDTH,
  height: HEIGHT,
  hang: HANG,
  hook: HOOK_Z,
  base: BASE_H,
  eye: EYE_Z,
  stem: STEM,
  disc: DISC,
  can: CAN,
  rule: RULE,
  anchors: {
    spring: [HANG[0] + 9, 0, HOOK_Z - 60],
    hanger: [HANG[0] + DISC.r, 0, EYE_Z - STEM],
    stand: [ROD[0], ROD[1], ROD_TOP],
    rule: [RULE.x + 5, RULE.y + 13, RULE.z1],
    brake: [STRIP.x + STRIP.w, STRIP.y + STRIP.d, STRIP.top - 60],
  },
};
if (process.argv.includes("--module")) {
  const ts = `// Generated by packages/apparatus/figures/mass-on-a-spring/build.mjs --module. Do not edit by hand.
// The stand's static drawing (the kit's audited items) and the layout the live layer needs, in
// units of 1 mm. The physics is not here: the live layer takes it from @pa/physics.
export const SPRING_SVG = ${JSON.stringify(compactSvg(svg))};

export const SPRING_LAYOUT = ${JSON.stringify(layout, (_, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "mass-on-a-spring", "art.ts"), ts);
  console.log("wrote art.ts", `${(ts.length / 1024).toFixed(0)} KB`, `${R.items.length} items`);
}
A.auditOrExit(R, P, {});
