// A projectile launcher on a long bench, drawn with the Anatomy kit (../../kit): a spring launcher
// that turns about its muzzle on a clamp, with a protractor beside it, on a heavy base with a rod;
// and along the bench a sheet of landing paper with a steel tape that reads centimetres from under the
// muzzle.
//
//   node build.mjs --module   writes ../../src/projectile-launcher/art.ts
//   bun page.ts               projectile-launcher-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed"
//
// The figure does no physics. The app (src/projectile-launcher/live.tsx) lifts the clamp, turns the
// barrel, and draws the ball, its path and its shadow from packages/physics.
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
// x runs toward the viewer; y along the bench, so the screen's right is toward -y. Plans are written in
// (u, x) with u = -y, along the bench to the right. The muzzle is over u = 0, x = 0.
const PER_M = 200;
const W = (u, x, z) => [x, -u, z];
const plan = (u0, u1, x0, x1, r = 1) => ({ x: x0, y: -u1, w: x1 - x0, d: u1 - u0, r });
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];

const TOP = plan(-62, 640, -44, 44, 2);
const TOP_H = 14;
const PAPER = { h: 0.4 }; // the ball lands on it
const TALLEST = 338; // the highest a ball goes
const REF = 60; // the muzzle's height as drawn; the app moves the clamp from here
const ROD = [-10, -19]; // u, x: behind the barrel's plane
const ROD_TOP = 116;
// Two targets, each shown when it is chosen. A hollow steel ball hangs under an electromagnet, on a
// stand of its own behind the ball's plane; and a tray of sand stands on the paper, and is slid along.
const HUNG = { u: 240, z: 180, r: 5, x: -30 };
const TRAY = { u: 240, r: 8, h: 1.6 };

const FIT = [...k.boxCorners(TOP, -TOP_H, 0), W(120, 0, TALLEST)];
const CAMERA = { pad: 10, azimuth: 24, elevation: 22 };
const WIDTH = 760;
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

// ---------- the bench, the landing paper and the tape ----------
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
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -TOP_H, 0, { along: "y", seed: 61 }) +
      B.wood(TOP, 0, { along: "y", seams: [-15, 16], seed: 59, gap: 4.6 }) +
      Ln([-15, 16].map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      B.shade("stand", plan(-46, 14, -34, 14), 0, 40, TOP),
  },
);
slab(
  "track",
  "track.paper",
  plan(20, 632, -14, 14, 0.4),
  0,
  PAPER.h,
  { tone: "hi", crease: "none" },
  {
    bevel: 0,
    steps: 1,
    material: "screen-white",
  },
);
{
  // The tape: a tick every centimetre would be finer than the drawing; every 5, longer every 10.
  const tape = plan(-2, 632, 19, 30, 0.4);
  const h = 0.5;
  const [minor, major] = [[], []];
  for (let cm = 0; cm <= 315; cm += 5) {
    const u = (cm / 100) * PER_M;
    const long = cm % 50 === 0 ? 6 : cm % 10 === 0 ? 4 : 2.2;
    (cm % 50 === 0 ? major : minor).push(path3([W(u, 19, h), W(u, 19 + long, h)]));
  }
  const numbers = Array.from({ length: 7 }, (_, i) => i * 50)
    .map((cm) =>
      k.faceTextSvg(
        planeMatrix(W((cm / 100) * PER_M + 2, 29, h), [0, -1, 0], [1, 0, 0]),
        String(cm),
        {
          size: 7,
          tone: "mid",
          anchor: "start",
        },
      ),
    )
    .join("");
  slab(
    "track",
    "track.tape",
    tape,
    0,
    h,
    { tone: "hi", crease: "none" },
    {
      bevel: 0,
      steps: 1,
      material: "rule",
      extra:
        Ln(minor.join(""), { tone: "lo", free: "end" }) +
        Ln(major.join(""), { tone: "mid", free: "end" }) +
        numbers,
    },
  );
}

// ---------- the stand ----------
{
  const base = plan(-46, 14, -34, 14, 3);
  slab(
    "stand",
    "stand.base",
    base,
    0,
    7,
    { tone: "mid" },
    {
      bevel: 0.8,
      steps: 5,
      material: "cast-iron",
      inner: Ln(k.sideSeam(base, 2.4, P, 5), { tone: "faint" }),
      extra: Ln(k.planOutline(k.insetPlan(base, 4), 7, P, 5), { tone: "faint" }),
    },
  );
  const [rx, ry] = W(...ROD, 0);
  cyl(
    "stand",
    "stand.collar",
    rx,
    ry,
    6,
    7,
    5,
    { tone: "mid" },
    { steps: 26, material: "cast-iron" },
  );
  cyl(
    "stand",
    "stand.rod",
    rx,
    ry,
    2.8,
    12,
    ROD_TOP - 12,
    { tone: "hi" },
    { steps: 18, material: "chrome" },
  );
}

// ---------- the clamp and the protractor, drawn with the muzzle at REF; the app lifts them ----------
{
  const head = { u: ROD[0], x: ROD[1] };
  slab(
    "launcher",
    "launcher.clamp",
    plan(head.u - 6, head.u + 6, head.x + 2.8, head.x + 9, 0.8),
    REF - 7,
    14,
    { tone: "mid" },
    {
      bevel: 0.5,
      material: "aluminium",
    },
  );
  // The protractor: a quarter disc standing behind the barrel, its centre at the muzzle, a mark every
  // ten degrees from level down to upright, since the barrel hangs back from the muzzle.
  const x0 = head.x + 9;
  const F = G.frameOf(W(0, x0, REF), [1, 0, 0], [0, 1, 0], [0, 0, -1]);
  const RAD = 25;
  const arc = Array.from({ length: 19 }, (_, i) => {
    const a = (i / 18) * (Math.PI / 2);
    return [RAD * Math.cos(a), RAD * Math.sin(a)];
  });
  const outline = [[3, -3], [RAD, -3], ...arc, [-3, RAD], [-3, 3]];
  const face = x0 + 1.4 + 0.02;
  const on = (r, a) => W(-r * Math.cos(a), face, REF - r * Math.sin(a));
  const marks = [];
  for (let d = 0; d <= 90; d += 10) {
    const a = (d * Math.PI) / 180;
    marks.push(path3([on(RAD, a), on(RAD - (d % 30 === 0 ? 5 : 3), a)]));
  }
  put(
    "launcher",
    "launcher.protractor",
    W(-10, x0 + 0.7, REF - 10),
    M(
      "enamel",
      S(G.prismOf(F, outline, 0, 1.4, P), { tone: "hi" }) +
        Ln(marks.join(""), { tone: "mid", free: "end" }),
    ),
    [A.prism(F, outline, 0, 1.4, { name: "launcher.protractor" })],
  );
}

// ---------- the stand that holds a target up, and the tray ----------
{
  const { u, z, r, x } = HUNG;
  const base = plan(u - 13, u + 13, x - 12, x + 12, 2);
  slab(
    "hanger",
    "hanger.base",
    base,
    0,
    5,
    { tone: "mid" },
    {
      bevel: 0.7,
      steps: 5,
      material: "cast-iron",
      inner: Ln(k.sideSeam(base, 1.8, P, 5), { tone: "faint" }),
      extra: Ln(k.planOutline(k.insetPlan(base, 3), 5, P, 5), { tone: "faint" }),
    },
  );
  const [rx, ry] = W(u, x, 0);
  cyl(
    "hanger",
    "hanger.rod",
    rx,
    ry,
    2.2,
    5,
    z + r + 6,
    { tone: "hi" },
    { steps: 18, material: "chrome" },
  );
  // The block on the rod's top carries the arm; the magnet hangs from the arm's end.
  const top = z + r + 11;
  const block = plan(u - 5, u + 5, x - 5, x + 5, 0.8);
  slab(
    "hanger",
    "hanger.block",
    block,
    top,
    9,
    { tone: "mid" },
    { bevel: 0.5, material: "aluminium" },
  );
  slab(
    "hanger",
    "hanger.arm",
    plan(u - 2, u + 2, x + 5, 4, 0.4),
    top + 2.5,
    4,
    { tone: "hi" },
    { bevel: 0.3, material: "aluminium" },
  );
  cyl(
    "hanger",
    "hanger.magnet",
    ...W(u, 0, 0).slice(0, 2),
    4,
    z + r,
    top + 2.5 - z - r,
    { tone: "mid" },
    { steps: 26, material: "copper" },
  );
}
{
  const { u, r, h } = TRAY;
  const [cx, cy] = W(u, 0, 0);
  cyl(
    "tray",
    "tray.rim",
    cx,
    cy,
    r,
    PAPER.h,
    h,
    { tone: "mid" },
    {
      steps: 40,
      material: "red-plastic",
      extra:
        `<path class="pl-sand" d="${k.ring(cx, cy, r - 1.1, PAPER.h + h, P, 40)}"/>` +
        Ln(k.ring(cx, cy, r - 1.1, PAPER.h + h, P, 40), { tone: "lo" }),
    },
  );
}

// ---------- settle, then write ----------
A.settle(R, P);
R.items.sort((a, b) => a.key - b.key);
const group = (part, extra = "") =>
  `<g class="pl-part" data-piece="${part}"${extra}>` +
  R.items
    .filter((i) => i.part === part)
    .map((i) => `<g class="it">${i.svg}</g>`)
    .join("") +
  `</g>`;
const LABEL =
  "A projectile launcher on a long bench. A spring launcher is clamped to a rod on a heavy iron base, with a protractor beside it to set its angle. Landing paper runs along the bench, and beside it a tape that reads centimetres from under the launcher's mouth.";
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: LABEL,
  body: `<g class="pl-rig">${group("bench")}${group("track")}<g data-tray>${group("tray")}</g><g data-ground></g>${group("stand")}<g data-head>${group("launcher")}</g><g class="pl-part" data-piece="launcher" data-barrel></g>${group("hanger")}<g data-behind></g><g data-flight></g></g>`,
  className: "pl-svg",
});
const layout = {
  P,
  width: WIDTH,
  height: HEIGHT,
  perMetre: PER_M,
  ref: REF,
  paper: PAPER.h,
  barrel: { long: 26, r: 4.6 },
  hung: HUNG,
  tray: TRAY,
  anchors: {
    hanger: [HUNG.u, HUNG.x, HUNG.z + 30],
    launcher: [-14, 0, REF],
    stand: [ROD[0], ROD[1], ROD_TOP],
    track: [330, 24, 1],
  },
};
if (process.argv.includes("--module")) {
  const ts = `// Generated by packages/apparatus/figures/projectile-launcher/build.mjs --module. Do not edit by hand.
// The bench's static drawing (the kit's audited items) and the layout the live layer needs. The
// physics is not here: the live layer takes it from @pa/physics. Points are [u, x, z]: along the bench
// to the right from under the muzzle, toward the viewer, and up, in units of 5 mm.
export const LAUNCHER_SVG = ${JSON.stringify(compactSvg(svg))};

export const LAUNCHER_LAYOUT = ${JSON.stringify(layout, (_, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "projectile-launcher", "art.ts"), ts);
  console.log(
    "wrote art.ts",
    `${(ts.length / 1024).toFixed(0)} KB`,
    `${R.items.length} items`,
    `${WIDTH}x${HEIGHT}`,
  );
}
A.auditOrExit(R, P, {});
