// Two gliders on an air track, drawn with the Anatomy kit (../../kit): a long worktop, the track with
// its rows of air holes on two feet, and the blower that feeds it.
//
//   node build.mjs --module   writes ../../src/collisions/art.ts
//   bun page.ts               collisions-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed"
//
// The figure does no physics. The gliders are drawn by the app (src/collisions/live.tsx), because
// they move and their bumpers and loads change.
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

const TOP = plan(-258, 216, -44, 48, 2);
const TOP_H = 12;
/** The track, 2 m long: a rail of this width, and the ridge the gliders sit astride. */
const TRACK = { u0: -200, wide: 16, low: 8, base: 14, ridge: 32 };

const FIT = [...k.boxCorners(TOP, -TOP_H, 0), ...k.boxCorners(TOP, 0, 74)];
// All but square on: a track that ran up the page would not look level.
const CAMERA = { pad: 12, azimuth: 2.5, elevation: 20 };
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
const END = TRACK.u0 + 400;
const feet = [-130, 130].map((u) => plan(u - 7, u + 7, -24, 24, 1.5));
const blower = plan(-252, -224, -16, 16, 3);
{
  const seams = [-16, 16];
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
        B.shade("track", plan(TRACK.u0, END, -TRACK.wide, TRACK.wide), 0, 7, TOP) +
        B.shade("blower", blower, 0, 7, TOP),
    },
  );
}

// ---------- the track on its feet ----------
feet.forEach((foot, i) =>
  slab(
    "track",
    `track.foot${i}`,
    foot,
    0,
    TRACK.low,
    { tone: "mid" },
    { bevel: 0.8, material: "cast-iron" },
  ),
);
{
  const { u0, wide, low, base, ridge } = TRACK;
  // One bar from end to end, seen along its length: a rail with a ridge on it.
  const F = G.frameOf(W(u0, 0, 0), [0, -1, 0], [1, 0, 0], [0, 0, 1]);
  const section = [
    [-wide, low],
    [wide, low],
    [wide, base],
    [0, ridge],
    [-wide, base],
  ];
  // Two rows of holes on the side that is seen, 4 cm apart: the air comes out of these.
  const holes = [0.3, 0.68]
    .flatMap((t, row) =>
      Array.from({ length: 49 }, (_, i) =>
        at(W(u0 + 8 + i * 8 - row * 4, wide * t, ridge - (ridge - base) * t)),
      ),
    )
    .map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`)
    .join("");
  let [fine, bold, words] = ["", "", ""];
  for (let cm = 0; cm <= 200; cm += 5) {
    const u = u0 + cm * 2;
    const down = cm % 50 === 0 ? 4 : cm % 10 === 0 ? 3 : 1.8;
    const d = path3([W(u, wide, base), W(u, wide, base - down)]);
    if (cm % 50 === 0) bold += d;
    else fine += d;
    if (cm % 50 === 0 && cm > 0 && cm < 200) {
      const [x, y] = at(W(u, wide, low - 6));
      words += `<text class="co-number" x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}">${cm}</text>`;
    }
  }
  const edge = path3([W(u0, wide, base), W(END, wide, base)]);
  put(
    "track",
    "track.bar",
    W(0, 0, 20),
    M("aluminium", S(G.prismOf(F, section, 0, 400, P), { tone: "hi" })) +
      `<path class="co-edge" d="${edge}"/><path class="co-holes" d="${holes}"/><path class="co-scale" d="${fine}"/><path class="co-scale" data-bold="" d="${bold}"/>${words}`,
    [A.prism(F, section, 0, 400, { name: "track.bar" })],
  );
  for (const [name, u] of [
    ["left", u0 - 3],
    ["right", END],
  ])
    slab(
      "track",
      `track.${name}`,
      plan(u, u + 3, -wide - 1, wide + 1, 0.6),
      low,
      38,
      { tone: "mid" },
      { bevel: 0.4, material: "black-plastic" },
    );
}

// ---------- the blower and its pipe ----------
{
  const vents = [5, 8, 11, 14].map((z) => path3([W(-247, 16, z), W(-229, 16, z)])).join("");
  slab(
    "blower",
    "blower.case",
    blower,
    0,
    30,
    { tone: "mid" },
    { bevel: 1.2, material: "cast-iron", extra: `<path class="co-vents" d="${vents}"/>` },
  );
  const ribs = Array.from({ length: 11 }, (_, i) => [i * 2.1, i % 2 ? 4.4 : 3.8]);
  turned("blower", "blower.pipe", W(-224, 0, 20), [0, -1, 0], ribs, "black-plastic");
}

// ---------- settle, then write ----------
A.settle(R, P);
const ordered = [...R.items].sort((a, b) => a.key - b.key);
const one = (i) =>
  `<g class="it co-part" data-piece="${i.part}"${i.part === "bench" ? ' data-material="bench-wood"' : ""}>${i.svg}</g>`;
const rig =
  ordered.map(one).join("") +
  `<g data-draw="marks"></g>` +
  `<g class="co-part" data-piece="left" data-draw="left"></g>` +
  `<g class="co-part" data-piece="right" data-draw="right"></g>`;
const LABEL =
  "A long aluminium air track with rows of small holes, on a wooden worktop, fed by a blower at its left end. An orange glider and a blue glider sit astride it.";
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: LABEL,
  body: `<g class="co-rig">${rig}</g>`,
  className: "co-svg",
});
const round6 = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
const layout = { P, width: WIDTH, height: HEIGHT, track: TRACK, perMetre: 200 };
if (process.argv.includes("--module")) {
  const ts = `// Generated by packages/apparatus/figures/collisions/build.mjs --module. Do not edit by hand.
// The bench's static drawing (the kit's audited items) and the layout the live layer needs. The
// physics is not here: the app takes it from @pa/physics. Points are [u, x, z]: to the right, toward
// the viewer, and up, in units of 5 mm.
export const COLLISION_SVG = ${JSON.stringify(compactSvg(svg))};

export const COLLISION_LAYOUT = ${JSON.stringify(layout, (key, v) => round6(v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "collisions", "art.ts"), ts);
  console.log("wrote art.ts", `${(ts.length / 1024).toFixed(0)} KB`, `${R.items.length} items`);
}
A.auditOrExit(R, P, {});
