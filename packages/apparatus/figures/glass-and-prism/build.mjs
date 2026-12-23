// A ray box and clear blocks on a sheet of paper, drawn with the Anatomy kit (../../kit): the worktop,
// the paper pinned to it, a power pack for the lamp and a boxwood rule.
//
//   node build.mjs --module   writes ../../src/glass-and-prism/art.ts
//   bun page.ts               glass-and-prism-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed"
//
// The figure does no physics. The ray box, the block or prism, the protractor and the light are drawn
// by the app (src/glass-and-prism/live.tsx), because they turn, change shape, or are clear.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as A from "../../kit/audit.mjs";
import { benchWith } from "../bench.mjs";
import { compactSvg } from "../compact-svg.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

// ---------- world: 1 unit = 1 mm, z up ----------
// x runs toward the viewer; plans are written in (u, x) with u = -y, to the screen's right.
const W = (u, x, z) => [x, -u, z];
const plan = (u0, u1, x0, x1, r = 1) => ({ x: x0, y: -u1, w: x1 - x0, d: u1 - u0, r });

const TOP = plan(-172, 172, -178, 152, 2);
const TOP_H = 12;
/** The sheet; light meets the glass at (0, 0) in the plan. */
const PAPER = plan(-142, 142, -134, 134, 0.5);
const SHEET = 0.4;
const PACK = { u0: 76, u1: 150, x0: -174, x1: -140, h: 34 };

const FIT = [
  ...k.boxCorners(TOP, -TOP_H, 0),
  W(PACK.u0, PACK.x0, PACK.h),
  W(PACK.u1, PACK.x0, PACK.h),
];
const CAMERA = { pad: 12, azimuth: 24, elevation: 46 };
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

// ---------- the worktop and the paper ----------
{
  const seams = [-96, -14, 68];
  const planks = seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join("");
  const pack = plan(PACK.u0, PACK.u1, PACK.x0, PACK.x1);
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
        B.side(TOP, -TOP_H, 0, { along: "y", seed: 11 }) +
        B.wood(TOP, 0, { along: "y", seams, seed: 91, gap: 5 }) +
        Ln(planks, { tone: "faint" }) +
        B.shade("pack", pack, 0, PACK.h, TOP),
    },
  );
  slab(
    "paper",
    "paper.sheet",
    PAPER,
    0,
    SHEET,
    { tone: "hi", crease: "none" },
    {
      bevel: 0,
      steps: 1,
      material: "screen-white",
    },
  );
  // A pin in each corner holds it flat.
  for (const [i, [u, x]] of [
    [-134, -126],
    [134, -126],
    [-134, 126],
    [134, 126],
  ].entries()) {
    const [px, py] = W(u, x, 0);
    cyl(
      "paper",
      `paper.pin-${i}`,
      px,
      py,
      3,
      SHEET,
      2,
      { tone: "hi" },
      { steps: 18, material: "brass" },
    );
  }
}

// ---------- the lamp's power pack ----------
{
  const part = "pack";
  const p = plan(PACK.u0, PACK.u1, PACK.x0, PACK.x1, 2);
  slab(
    part,
    "pack.case",
    p,
    0,
    PACK.h,
    { tone: "mid" },
    {
      bevel: 1,
      material: "cast-iron",
      inner: Ln(k.sideSeam(p, 7, P, 3), { tone: "faint" }),
      extra: Ln(
        [0, 1, 2, 3, 4]
          .map((i) =>
            k.lineOnTop(
              W(PACK.u0 + 10 + i * 5, PACK.x0 + 8, 0).slice(0, 2),
              W(PACK.u0 + 10 + i * 5, PACK.x1 - 8, 0).slice(0, 2),
              PACK.h,
              P,
            ),
          )
          .join(""),
        { tone: "lo", free: true },
      ),
    },
  );
  const [kx, ky] = W(PACK.u1 - 16, (PACK.x0 + PACK.x1) / 2, 0);
  cyl(
    part,
    "pack.knob",
    kx,
    ky,
    7,
    PACK.h,
    6,
    { tone: "mid" },
    {
      steps: 28,
      material: "black-plastic",
      extra: Ln(k.knurl(kx, ky, 7, PACK.h, PACK.h + 6, 28, P), { tone: "lo" }),
    },
  );
  // Two terminals on its front, where the lamp's lead goes.
  for (const [i, u] of [PACK.u0 + 12, PACK.u0 + 26].entries())
    turned(
      part,
      `pack.terminal-${i}`,
      W(u, PACK.x1, 14),
      [1, 0, 0],
      [
        [0, 3.4],
        [5, 3.4],
      ],
      i ? "black-plastic" : "red-plastic",
      { steps: 18 },
    );
}

// ---------- settle, then write ----------
A.settle(R, P);
const ordered = [...R.items].sort((a, b) => a.key - b.key);
const one = (i) =>
  `<g class="it gp-part" data-piece="${i.part}"${i.part === "bench" ? ' data-material="bench-wood"' : ""}>${i.svg}</g>`;
const pick = (f) => ordered.filter(f).map(one).join("");
const rig =
  pick((i) => i.part !== "pack") +
  `<g data-draw="print"></g>` +
  `<g data-draw="light"></g>` +
  pick((i) => i.part === "pack") +
  `<g class="gp-part" data-piece="box" data-draw="box"></g>` +
  `<g class="gp-part" data-piece="block" data-draw="block"></g>`;
const LABEL =
  "A sheet of paper pinned to a wooden worktop, seen from above at a slant. A black ray box sends a narrow ray across it to a clear glass block standing on the paper, over a printed protractor. A power pack for the lamp stands behind.";
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: LABEL,
  body: `<g class="gp-rig">${rig}</g>`,
  className: "gp-svg",
});
const round6 = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
const layout = {
  P,
  width: WIDTH,
  height: HEIGHT,
  sheet: SHEET,
  paper: { across: 142, deep: 134 },
  terminals: [PACK.u0 + 12, PACK.u0 + 26].map((u) => [u, PACK.x1 + 5, 14]),
  anchors: { pack: [PACK.u1 - 16, (PACK.x0 + PACK.x1) / 2, PACK.h + 6], paper: [112, 104, 0] },
};
if (process.argv.includes("--module")) {
  const ts = `// Generated by packages/apparatus/figures/glass-and-prism/build.mjs --module. Do not edit by hand.
// The bench's static drawing (the kit's audited items) and the layout the live layer needs. The
// physics is not here: the app takes it from @pa/physics. Points are [u, x, z]: to the right, toward
// the viewer, and up, in mm.
export const GLASS_SVG = ${JSON.stringify(compactSvg(svg))};

export const GLASS_LAYOUT = ${JSON.stringify(layout, (key, v) => round6(v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "glass-and-prism", "art.ts"), ts);
  console.log("wrote art.ts", `${(ts.length / 1024).toFixed(0)} KB`, `${R.items.length} items`);
}
A.auditOrExit(R, P, {});
