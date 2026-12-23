// A trolley on a ramp, drawn with the Anatomy kit (../../kit): a long worktop, a retort stand that
// holds the ramp's upper end, and the block its foot turns on.
//
//   node build.mjs --module   writes ../../src/trolley-on-a-ramp/art.ts
//   bun page.ts               trolley-on-a-ramp-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed"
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

const TOP = plan(-236, 226, -52, 44, 2);
const TOP_H = 12;
/** The ramp, 2 m long, turns about its foot. */
const FOOT = { u: 196, z: 10 };
const STAND = { u: -146, x: -24, tall: 178, r: 1.6 };
const STEEPEST = (20 * Math.PI) / 180;

const FIT = [
  ...k.boxCorners(TOP, -TOP_H, 0),
  W(STAND.u, STAND.x, STAND.tall),
  W(FOOT.u - 400 * Math.cos(STEEPEST), 0, FOOT.z + 400 * Math.sin(STEEPEST) + 26),
];
// Nearly square on, so that a gentle slope is seen to go down.
const CAMERA = { pad: 12, azimuth: 7, elevation: 20 };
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
        B.shade("stand", base, 0, 5, TOP) +
        B.shade("foot", block, 0, 8, TOP),
    },
  );
}

// ---------- the stand and the ramp's foot ----------
{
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
  `<g class="tr-part" data-piece="sensor" data-draw="sensor"></g>`;
const LABEL =
  "A long aluminium ramp on a wooden worktop, its upper end held by a clamp on a retort stand. A small trolley stands on it, and a motion sensor at the top looks down the ramp.";
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: LABEL,
  body: `<g class="tr-rig">${rig}</g>`,
  className: "tr-svg",
});
const round6 = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
const layout = { P, width: WIDTH, height: HEIGHT, foot: FOOT, stand: STAND, perMetre: 200 };
if (process.argv.includes("--module")) {
  const ts = `// Generated by packages/apparatus/figures/trolley-on-a-ramp/build.mjs --module. Do not edit by hand.
// The bench's static drawing (the kit's audited items) and the layout the live layer needs. The
// physics is not here: the app takes it from @pa/physics. Points are [u, x, z]: to the right, toward
// the viewer, and up, in units of 5 mm.
export const TROLLEY_SVG = ${JSON.stringify(compactSvg(svg))};

export const TROLLEY_LAYOUT = ${JSON.stringify(layout, (key, v) => round6(v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "trolley-on-a-ramp", "art.ts"), ts);
  console.log("wrote art.ts", `${(ts.length / 1024).toFixed(0)} KB`, `${R.items.length} items`);
}
A.auditOrExit(R, P, {});
