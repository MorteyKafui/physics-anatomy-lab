// Air in a syringe, drawn with the Anatomy kit (../../kit): a glass syringe lying level between two
// uprights, a water jacket round its barrel, a dial gauge on its nozzle and a heater for the water.
//
//   node build.mjs --module   writes ../../src/gas-syringe/art.ts
//   bun page.ts               gas-syringe-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed"
//
// The figure does no physics. The barrel, the jacket, the plunger, the gauge's needle and the
// heater's number are drawn by the app (src/gas-syringe/live.tsx), which knows where they are.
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
const ALONG = [0, -1, 0]; // the screen's right, in the world

const TOP = plan(-176, 172, -48, 92, 2);
const TOP_H = 12;
// The syringe lies along u at this height. 60 ml inside 26.7 mm is 107 mm long.
const AXIS = 52;
const BARREL = { u0: -58, r: 13.35, wall: 1.4, perMl: 1000 / (Math.PI * 13.35 ** 2) };
const JACKET = { u0: -58, u1: 60, r: 23 };
const UPRIGHT = { half: 28, thick: 8, h: 80 };
const GAUGE = { u: -130, r: 30, front: 8, most: 400 };
const BOX = { u0: -14, u1: 58, x0: 46, x1: 84, h: 24 };

const FIT = [
  ...k.boxCorners(TOP, -TOP_H, 0),
  W(GAUGE.u, 0, AXIS + GAUGE.r + 4),
  W(JACKET.u1 + UPRIGHT.thick, -UPRIGHT.half, UPRIGHT.h),
];
const CAMERA = { pad: 12, azimuth: 28, elevation: 27 };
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
const uprights = [
  plan(JACKET.u0 - UPRIGHT.thick, JACKET.u0, -UPRIGHT.half, UPRIGHT.half, 1.5),
  plan(JACKET.u1, JACKET.u1 + UPRIGHT.thick, -UPRIGHT.half, UPRIGHT.half, 1.5),
];
const box = plan(BOX.u0, BOX.u1, BOX.x0, BOX.x1, 2);
{
  const seams = [-14, 34, 66];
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
        B.side(TOP, -TOP_H, 0, { along: "y", seed: 31 }) +
        B.wood(TOP, 0, { along: "y", seams, seed: 77, gap: 4.6 }) +
        Ln(planks, { tone: "faint" }) +
        // The barrel hangs clear of the worktop between its uprights.
        B.shade("syringe", plan(JACKET.u0, JACKET.u1, -JACKET.r, JACKET.r), 0, 40, TOP, {
          touch: 0,
        }),
    },
  );
}

// ---------- the uprights ----------
for (const [i, p] of uprights.entries())
  slab(
    "stand",
    `stand.upright-${i}`,
    p,
    0,
    UPRIGHT.h,
    { tone: "mid" },
    {
      bevel: 0.8,
      material: "black-plastic",
      under: B.shade("stand", p, 0, 30, TOP),
      slot: `upright-${i}`,
      extra: Dots(
        [-1, 1].map((s) => at(W(p.y ? -p.y - p.d / 2 : 0, s * 20, UPRIGHT.h))),
        {
          size: 0.6,
          tone: "lo",
        },
      ),
    },
  );

// ---------- the pressure gauge ----------
{
  const part = "gauge";
  const [gx, gy] = W(GAUGE.u, 0, 0);
  cyl(
    part,
    "gauge.foot",
    gx,
    gy,
    17,
    0,
    5,
    { tone: "mid" },
    {
      steps: 34,
      material: "cast-iron",
      under: "",
    },
  );
  cyl(
    part,
    "gauge.post",
    gx,
    gy,
    3.6,
    5,
    AXIS - GAUGE.r - 5 - 0.2,
    { tone: "hi" },
    {
      steps: 16,
      material: "chrome",
    },
  );
  // The brass pipe from the nozzle, through the upright.
  const from = GAUGE.u + GAUGE.r;
  const long = JACKET.u0 - UPRIGHT.thick - from;
  turned(
    part,
    "gauge.pipe",
    W(from, 0, AXIS),
    ALONG,
    [
      [0, 3.4],
      [long * 0.35, 3.4],
      [long * 0.35, 5.6],
      [long * 0.7, 5.6],
      [long * 0.7, 3.4],
      [long, 3.4],
    ],
    "brass",
    { steps: 20 },
  );
  // The case, its dial toward the viewer.
  const F = W(GAUGE.u, -GAUGE.front, AXIS);
  turned(
    part,
    "gauge.case",
    F,
    [1, 0, 0],
    [
      [0, GAUGE.r - 2],
      [1.5, GAUGE.r],
      [2 * GAUGE.front - 1, GAUGE.r],
      [2 * GAUGE.front, GAUGE.r - 1.2],
    ],
    "brass",
    { steps: 48 },
  );
  const face = 2 * GAUGE.front - GAUGE.front + 0.05;
  const spot = (deg, r) =>
    W(
      GAUGE.u + r * Math.cos((deg * Math.PI) / 180),
      face,
      AXIS + r * Math.sin((deg * Math.PI) / 180),
    );
  const degOf = (kpa) => 225 - (270 * kpa) / GAUGE.most;
  const ring = Array.from({ length: 49 }, (_, i) => spot((i * 360) / 48, GAUGE.r - 3));
  const [minor, major] = [[], []];
  for (let kpa = 0; kpa <= GAUGE.most; kpa += 10) {
    const long = kpa % 100 === 0 ? 5 : kpa % 50 === 0 ? 3.6 : 2.2;
    (kpa % 50 === 0 ? major : minor).push(
      path3([spot(degOf(kpa), GAUGE.r - 4.6), spot(degOf(kpa), GAUGE.r - 4.6 - long)]),
    );
  }
  const text = (words, u, z, size) =>
    k.faceTextSvg(planeMatrix(W(GAUGE.u + u, face, AXIS + z), [0, -1, 0], [0, 0, -1]), words, {
      size,
      tone: "hi",
      anchor: "middle",
    });
  const numbers = [0, 100, 200, 300, 400]
    .map((kpa) => {
      const a = (degOf(kpa) * Math.PI) / 180;
      return text(String(kpa), Math.cos(a) * 14.6, Math.sin(a) * 14.6 - 1.8, 5.4);
    })
    .join("");
  put(
    part,
    "gauge.dial",
    W(GAUGE.u, face, AXIS),
    `<path class="gs-dial" d="${path3(ring, true)}"/>` +
      Ln(minor.join(""), { tone: "lo", free: true }) +
      Ln(major.join(""), { tone: "mid", free: true }) +
      numbers +
      text("kPa", 0, 6.5, 5),
    [
      A.solid(
        G.frameAlong(W(GAUGE.u, GAUGE.front, AXIS), [1, 0, 0]),
        [
          [0, GAUGE.r - 3],
          [0.1, GAUGE.r - 3],
        ],
        { name: "gauge.dial" },
      ),
    ],
  );
}

// ---------- the heater ----------
{
  const part = "heater";
  slab(
    part,
    "heater.case",
    box,
    0,
    BOX.h,
    { tone: "mid" },
    {
      bevel: 0.8,
      material: "aluminium",
      under: B.shade(part, box, 0, BOX.h, TOP),
      inner: Ln(k.sideSeam(box, 6, P, 3), { tone: "faint" }),
    },
  );
  const win = plan(BOX.u0 + 5, BOX.u0 + 47, BOX.x1 - 27, BOX.x1 - 7, 0.6);
  slab(
    part,
    "heater.window",
    win,
    BOX.h,
    0.4,
    { tone: "hi", crease: "none" },
    {
      bevel: 0,
      steps: 2,
      material: "lcd",
      extra: k
        .faceTextSvg(
          planeMatrix(W(BOX.u0 + 44, BOX.x1 - 11.5, BOX.h + 0.4), [0, -1, 0], [1, 0, 0]),
          "20 °C",
          { size: 12, tone: "hi", anchor: "end" },
        )
        .replace("<text", '<text data-digits="heater"'),
    },
  );
  const [kx, ky] = W(BOX.u1 - 12, BOX.x1 - 17, 0);
  cyl(
    part,
    "heater.knob",
    kx,
    ky,
    7,
    BOX.h,
    6,
    { tone: "mid" },
    {
      steps: 28,
      material: "black-plastic",
      extra: Ln(k.knurl(kx, ky, 7, BOX.h, BOX.h + 6, 30, P), { tone: "lo" }),
    },
  );
  // Where the two hoses leave it for the jacket.
  for (const [i, u] of [BOX.u0 + 12, BOX.u1 - 12].entries()) {
    const [px, py] = W(u, BOX.x0 + 5, 0);
    cyl(
      part,
      `heater.port-${i}`,
      px,
      py,
      3,
      BOX.h,
      4,
      { tone: "hi" },
      { steps: 16, material: "brass" },
    );
  }
}

// ---------- settle, then write ----------
A.settle(R, P);
const ordered = [...R.items].sort((a, b) => a.key - b.key);
const PIECE = { stand: "syringe" };
const one = (i) =>
  `<g class="it gs-part" data-piece="${PIECE[i.part] ?? i.part}"${i.part === "bench" ? ' data-material="bench-wood"' : ""}>${i.svg}</g>`;
const pick = (f) => ordered.filter(f).map(one).join("");
// The far upright stands behind the barrel and in front of the plunger's rod outside it; the near
// one, the gauge and the heater are in front.
const rig =
  pick((i) => i.part === "bench") +
  `<g class="gs-part" data-piece="plunger" data-draw="outside"></g>` +
  pick((i) => i.slot === "upright-1") +
  `<g class="gs-part" data-piece="syringe" data-draw="barrel"></g>` +
  pick((i) => i.slot === "upright-0") +
  pick((i) => i.part === "gauge") +
  `<g data-draw="needle"></g>` +
  pick((i) => i.part === "heater") +
  `<g class="gs-part" data-piece="heater" data-draw="hoses"></g>`;
const LABEL =
  "A glass syringe lying level between two black uprights on a wooden worktop. A clear water jacket surrounds its barrel, joined by two hoses to a heater with a digital display. A round brass pressure gauge is on its nozzle at the left, and its plunger comes out at the right.";
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: LABEL,
  body: `<g class="gs-rig">${rig}</g>`,
  className: "gs-svg",
});
const round6 = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
const layout = {
  P,
  width: WIDTH,
  height: HEIGHT,
  axis: AXIS,
  barrel: BARREL,
  jacket: JACKET,
  upright: UPRIGHT.thick,
  gauge: { u: GAUGE.u, r: GAUGE.r, x: GAUGE.front + 0.05, most: GAUGE.most },
  ports: [BOX.u0 + 12, BOX.u1 - 12].map((u) => [u, BOX.x0 + 5, BOX.h + 4]),
  anchors: {
    syringe: [0, 0, AXIS + JACKET.r],
    plunger: [JACKET.u1 + 16, 0, AXIS + 5],
    gauge: [GAUGE.u, 0, AXIS + GAUGE.r],
    heater: [BOX.u1 - 12, BOX.x1 - 17, BOX.h + 6],
  },
};
if (process.argv.includes("--module")) {
  const ts = `// Generated by packages/apparatus/figures/gas-syringe/build.mjs --module. Do not edit by hand.
// The bench's static drawing (the kit's audited items) and the layout the live layer needs. The
// physics is not here: the app takes it from @pa/physics. Points are [u, x, z]: to the right, toward
// the viewer, and up, in mm.
export const SYRINGE_SVG = ${JSON.stringify(compactSvg(svg))};

export const SYRINGE_LAYOUT = ${JSON.stringify(layout, (key, v) => round6(v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "gas-syringe", "art.ts"), ts);
  console.log("wrote art.ts", `${(ts.length / 1024).toFixed(0)} KB`, `${R.items.length} items`);
}
A.auditOrExit(R, P, {});
