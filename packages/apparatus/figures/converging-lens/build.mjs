// The converging lens practicals on a laboratory bench, drawn with the Anatomy kit (`../../kit`),
// as the WASSCE guide sets them out: an optical bench (a cast-iron bed on two feet, with a
// boxwood metre scale along its front), and riding on it in saddles that read the scale at their
// centre mark: the illuminated object (a ray box with a cross-wire gauze in its window), the
// biconvex glass lens in its ring holder, the white screen, and for the two-pin method the object
// pin and the search pin, each upright in a cork. One drawing serves both practicals: each lab
// shows the parts its method uses. The holders, the gauze and the pins are drawn by the app
// (they move); this script draws everything else and fixes where those go.
//
//   node build.mjs            writes ../../src/converging-lens-art.ts and converging-lens.html
//   node build.mjs --light    converging-lens-light.html too
//   node build.mjs --audit    must end "audit passed"
//   node build.mjs --concave  the page alone, with the diverging lens in place (--audit works too)
//
// The figure does no physics. Where each holder stands, how high the gauze and the pins' tips
// are, and the image on the screen come from packages/experiments at run time.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as A from "../../kit/audit.mjs";
import { benchWith, solidOnly } from "../bench.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const THEME = process.argv.includes("--light") ? "light" : "dark";
const CONCAVE = process.argv.includes("--concave");

// ---------- world: 1 unit = 2 mm, z up ----------
// x runs toward the viewer (the front of the bench); y along the bench, so the screen's right is
// toward −y. Plans are written here in (u, x) with u = −y, "along the bench to the right".
const PER_M = 500;
const W = (u, x, z) => [x, -u, z];
const plan = (u0, u1, x0, x1, r = 1) => ({ x: x0, y: -u1, w: x1 - x0, d: u1 - u0, r });
const ALONG = [0, -1, 0]; // the screen's right, along the rule, in the world

// The worktop.
const TOP = plan(-326, 326, -56, 66, 2);
const TOP_H = 14;
// The optical bench: two cast-iron feet, the bed on them, the scale along the bed's front edge.
const FOOT = { w: 18, x0: -32, x1: 36, h: 7 };
const BED = { u0: -292, u1: 292, x0: -14, x1: 14, z0: 7, z1: 19 };
const SCALE = { x0: 4, x1: 14, h: 0.8 }; // boxwood strip let into the bed's top, at the front
const ZERO_U = -250; // the scale's zero; 100 cm is at +250
const RAIL_Z = BED.z1 + SCALE.h; // the top the saddles ride on
// The optical axis: the height of the lens's centre, the gauze's centre and the pins' tips.
const AXIS = 84;
// A saddle: as wide along the bench as a holder (2 cm), riding on the bed behind the scale, with
// an index tongue over the scale that marks its centre.
const SAD = { half: 5, x0: -18, x1: 3, h: 8 };
const SAD_Z = BED.z1; // a saddle sits on the bed
const SAD_TOP = SAD_Z + SAD.h;

// Where each moving part stands in this drawing, m along the scale: the app moves it from here.
const REST = { raybox: 0.06, "pin-object": 0.24, lens: 0.46, "pin-search": 0.72, screen: 0.9 };
const uOf = (m) => ZERO_U + m * PER_M;

const FIT = [
  ...k.boxCorners(TOP, -TOP_H, 0),
  ...Object.values(REST).flatMap((m) => [
    W(uOf(m), -20, AXIS + 30),
    W(uOf(m) - 30, -20, AXIS + 24),
  ]),
];
const CAMERA = { pad: 14, azimuth: 26, elevation: 30 };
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
function planeMatrix(o, right, down) {
  const O = at(o);
  const R = at(add(o, right));
  const D = at(add(o, down));
  const f = (v) => Math.round(v * 1000) / 1000;
  return `matrix(${f(R[0] - O[0])} ${f(R[1] - O[1])} ${f(D[0] - O[0])} ${f(D[1] - O[1])} ${f(O[0])} ${f(O[1])})`;
}
const path3 = (points, closed = false) => k.pathOf(points.map(at), closed);
const V = G.viewOf(P);
// Which way along the bench is nearer the viewer: the app draws holders in that order.
const NEARER = G.dot3(ALONG, V) > 0 ? 1 : -1;
// The screen's face toward the lens (−u) must be the one in view, or the image cannot be seen.
if (G.dot3(mul(ALONG, -1), V) <= 0) throw new Error("the screen's lit face is turned away");

// ---------- recorder ----------
// Taken apart: each holder lifts off the bed, one after another along the bench.
const MOVABLE = ["raybox", "pin-object", "lens", "pin-search", "screen"];
const MOVES = Object.fromEntries(MOVABLE.map((p) => [p, [0, 0, 36]]));
const ORDER = MOVABLE;
const STAGGER = 0.1;
const R = A.recorder(P, { order: ORDER, spring: { stagger: 0.035 } });
const pieceOf = (part) => (MOVABLE.includes(part) ? part : "stand");
const moveOf = (part) => MOVES[pieceOf(part)] ?? [0, 0, 0];
/** The part an item belongs to on a part card (a slot's pieces are its holder's). */
function put(part, name, ref, svg, shapes, extra = {}) {
  return R.put({
    name,
    at: ref,
    svg,
    shapes: shapes.map(R.solid),
    part,
    piece: pieceOf(extra.slotPart ?? part),
    move: moveOf(extra.slotPart ?? part),
    ...extra,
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

// ---------- the worktop ----------
{
  const seams = [-30, 40];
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
        B.side(TOP, -TOP_H, 0, { along: "y", seed: 43 }) +
        B.wood(TOP, 0, { along: "y", seams, seed: 37, gap: 4.6 }) +
        Ln(planks, { tone: "faint" }) +
        // The bed is long and heavy: it stands on two feet, clear of the bench between them.
        B.shade("rule", plan(BED.u0, BED.u1, BED.x0, BED.x1), 0, 34, TOP, { touch: 0 }) +
        [-1, 1]
          .map((s) =>
            B.shade(
              "rule",
              plan(s * 282 - FOOT.w / 2, s * 282 + FOOT.w / 2, FOOT.x0, FOOT.x1),
              0,
              FOOT.h,
              TOP,
            ),
          )
          .join(""),
    },
  );
}

// ---------- the optical bench: feet, bed, scale ----------
{
  for (const [i, s] of [-1, 1].entries()) {
    const c = s * 282;
    const foot = plan(c - FOOT.w / 2, c + FOOT.w / 2, FOOT.x0, FOOT.x1, 2);
    slab(
      "rule",
      `rule.foot-${i}`,
      foot,
      0,
      FOOT.h,
      { tone: "mid" },
      {
        bevel: 0.8,
        extra: Dots(
          [FOOT.x0 + 5, FOOT.x1 - 5].map((x) => at(W(c, x, FOOT.h))),
          { size: 0.5, tone: "lo" },
        ),
      },
    );
    // A levelling screw in each end of the foot, its knurled head standing on the worktop.
    for (const [j, x] of [FOOT.x0 + 5, FOOT.x1 - 5].entries()) {
      const [wx, wy] = W(c, x, 0);
      cyl(
        "rule",
        `rule.screw-${i}-${j}`,
        wx,
        wy,
        0.9,
        FOOT.h,
        2.4,
        { tone: "mid" },
        {
          steps: 10,
          material: "chrome",
        },
      );
    }
  }
  const bed = plan(BED.u0, BED.u1, BED.x0, BED.x1, 1);
  slab(
    "rule",
    "rule.bed",
    bed,
    BED.z0,
    BED.z1 - BED.z0,
    { tone: "mid" },
    {
      bevel: 0.6,
      inner: Ln(k.sideSeam(bed, BED.z0 + 3, P, 3), { tone: "faint" }),
      extra:
        B.brushed(bed, BED.z1, { along: "y", seed: 47, gap: 2.8 }) +
        Ln(
          k.lineOnTop(
            W(BED.u0 + 2, -4, 0).slice(0, 2),
            W(BED.u1 - 2, -4, 0).slice(0, 2),
            BED.z1,
            P,
          ),
          { tone: "lo" },
        ),
    },
  );
  // The boxwood scale: millimetre ticks would be finer than the drawing; centimetre ticks, a
  // longer one every 5 cm, numbers every 10.
  const strip = plan(ZERO_U - 6, -ZERO_U + 6, SCALE.x0, SCALE.x1, 0.3);
  const minor = [];
  const major = [];
  for (let c = 0; c <= 100; c += 1) {
    const u = uOf(c / 100);
    const long = c % 10 === 0 ? 5.5 : c % 5 === 0 ? 4 : 2.4;
    (c % 10 === 0 ? major : minor).push(
      k.segment(W(u, SCALE.x0, BED.z1 + SCALE.h), W(u, SCALE.x0 + long, BED.z1 + SCALE.h), P),
    );
  }
  const numbers = Array.from({ length: 11 }, (_, i) => i * 10)
    .map((c) =>
      k.faceTextSvg(
        planeMatrix(W(uOf(c / 100), SCALE.x0 + 8.6, BED.z1 + SCALE.h), [0, -1, 0], [1, 0, 0]),
        String(c),
        { size: 4.4, tone: "mid", anchor: "middle" },
      ),
    )
    .join("");
  put(
    "rule",
    "rule.scale",
    W(0, (SCALE.x0 + SCALE.x1) / 2, BED.z1 + SCALE.h / 2),
    `<g data-material="rule">` +
      S(k.slabOf(strip, BED.z1, SCALE.h, P, 2, 0), { tone: "hi", crease: "none" }) +
      Ln(minor.join(""), { tone: "lo", free: "end" }) +
      Ln(major.join(""), { tone: "mid", free: "end" }) +
      numbers +
      `</g>`,
    [A.slab(strip, BED.z1, SCALE.h, { name: "rule.scale" }, 2)],
  );
  // End stops: a cast block at each end of the bed, a screw in its top.
  for (const [i, s] of [-1, 1].entries()) {
    const u0 = s < 0 ? BED.u0 : BED.u1 - 6;
    const stop = plan(u0, u0 + 6, BED.x0, BED.x1, 0.8);
    slab(
      "rule",
      `rule.stop-${i}`,
      stop,
      BED.z1,
      8,
      { tone: "mid" },
      {
        bevel: 0.5,
        extra: Dots([at(W(u0 + 3, 0, BED.z1 + 8))], { size: 0.5, tone: "lo" }),
      },
    );
  }
}

// ---------- the holders (drawn by the app at their places) ----------
/**
 * A saddle at u: an aluminium block that rides on the bed behind the scale, a knurled thumb
 * screw at its back to lock it, an index tongue over the scale with the centre mark, and a socket
 * on top for the holder's rod. Returns the socket's top.
 */
function saddle(part, slotPart, u) {
  const extra = { slot: slotPart, slotPart };
  const p = plan(u - SAD.half, u + SAD.half, SAD.x0, SAD.x1, 1);
  slab(
    part,
    `${part}.saddle`,
    p,
    SAD_Z,
    SAD.h,
    { tone: "mid" },
    {
      bevel: 0.6,
      material: "aluminium",
      under: B.shade(part, p, SAD_Z, SAD.h + 6, plan(BED.u0, BED.u1, BED.x0, BED.x1)),
      inner: Ln(k.sideSeam(p, SAD_Z + 2.4, P, 3), { tone: "faint" }),
      ...extra,
    },
  );
  // The index tongue: a thin chrome plate over the scale, its point the holder's centre mark.
  const tongueF = G.frameOf(W(u, SAD.x1, RAIL_Z), [0, 0, 1], [1, 0, 0], ALONG);
  const tongue = [
    [0, -3.2],
    [7, -1.2],
    [9.5, 0],
    [7, 1.2],
    [0, 3.2],
  ];
  put(
    part,
    `${part}.index`,
    W(u, SAD.x1 + 4, RAIL_Z + 0.6),
    `<g data-material="chrome">` +
      S(G.prismOf(tongueF, tongue, 0, 0.8, P), { tone: "hi" }) +
      `</g>`,
    [A.prism(tongueF, tongue, 0, 0.8, { name: `${part}.index` })],
    extra,
  );
  // The thumb screw at the back: a knurled black head on a short stem.
  const [sx, sy] = W(u, SAD.x0, 0);
  const sF = G.frameAlong([sx, sy, SAD_Z + SAD.h / 2], [-1, 0, 0]);
  put(
    part,
    `${part}.lock`,
    G.pointOf(sF, 3, 0, 0),
    `<g data-material="black-plastic">` +
      S(
        G.solidOf(
          [
            [0, 0.9],
            [1.6, 0.9],
            [1.6, 2.6],
            [4.4, 2.6],
          ],
          sF,
          P,
          { steps: 14 },
        ),
        {
          tone: "mid",
        },
      ) +
      `</g>`,
    [
      A.solid(
        sF,
        [
          [0, 0.9],
          [1.6, 0.9],
          [1.6, 2.6],
          [4.4, 2.6],
        ],
        { name: `${part}.lock` },
      ),
    ],
    extra,
  );
  // The socket for the rod.
  const [cx, cy] = W(u, -6, 0);
  cyl(
    part,
    `${part}.socket`,
    cx,
    cy,
    3.4,
    SAD_TOP,
    4,
    { tone: "mid" },
    {
      steps: 18,
      material: "aluminium",
      ...extra,
    },
  );
  return { cx, cy, z: SAD_TOP + 4 };
}

/** A chrome rod standing in a socket, up to height z1. */
function rod(part, slotPart, s, z1, r = 1.5) {
  cyl(
    part,
    `${part}.rod`,
    s.cx,
    s.cy,
    r,
    s.z,
    z1 - s.z,
    { tone: "hi" },
    {
      steps: 14,
      material: "chrome",
      slot: slotPart,
      slotPart,
    },
  );
}

// The illuminated object: a lamp house on a platform, and in front of it (toward the lens) a black
// frame holding a tall window of ground glass the lamp lights from behind. The cross-wire gauze
// slides up and down the window (the app moves it); its plane is the holder's centre mark. The
// lamp house stands clear of the window, so the window and the gauze are seen past it.
const RAY = (() => {
  const part = "raybox";
  const u = uOf(REST.raybox);
  const s = saddle(part, part, u);
  const extra = { slot: part, slotPart: part };
  const cx = -6;
  rod(part, part, s, AXIS - 22);
  const deckZ = AXIS - 22;
  const deck = plan(u - 30, u + 3, -20, 8, 1);
  slab(
    part,
    `${part}.deck`,
    deck,
    deckZ,
    2.4,
    { tone: "mid" },
    {
      bevel: 0.4,
      material: "aluminium",
      extra: Dots(
        [
          [u - 27, -13],
          [u - 27, 1],
        ].map(([a, b]) => at(W(a, b, deckZ + 2.4))),
        { size: 0.45, tone: "lo" },
      ),
      ...extra,
    },
  );
  const z0 = deckZ + 2.4;
  // The lamp house: black steel, vent slots on its roof, a cable gland at its back.
  const body = plan(u - 29, u - 13, -15, 1, 1.2);
  const h = 30;
  const vents = [];
  for (let i = 0; i < 4; i++) {
    const vx = -12 + i * 3.4;
    vents.push(
      path3(
        [
          W(u - 26, vx, z0 + h),
          W(u - 16, vx, z0 + h),
          W(u - 16, vx + 1.3, z0 + h),
          W(u - 26, vx + 1.3, z0 + h),
        ],
        true,
      ),
    );
  }
  slab(
    part,
    `${part}.house`,
    body,
    z0,
    h,
    { tone: "mid" },
    {
      bevel: 0.8,
      material: "black-iron",
      inner: Ln(k.sideSeam(body, z0 + 4, P, 3), { tone: "faint" }),
      extra: Ln(vents.join(""), { tone: "lo" }),
      ...extra,
    },
  );
  const gF = G.frameAlong(W(u - 29, cx - 1, z0 + 10), mul(ALONG, -1));
  put(
    part,
    `${part}.gland`,
    G.pointOf(gF, 1.5, 0, 0),
    `<g data-material="black-plastic">` +
      S(
        G.solidOf(
          [
            [0, 2.4],
            [3, 2.4],
            [3, 1.4],
            [5, 1.4],
          ],
          gF,
          P,
          { steps: 14 },
        ),
        { tone: "mid" },
      ) +
      `</g>`,
    [
      A.solid(
        gF,
        [
          [0, 2.4],
          [3, 2.4],
          [3, 1.4],
          [5, 1.4],
        ],
        { name: `${part}.gland` },
      ),
    ],
    extra,
  );
  // The window frame: four black bars round a tall window of ground glass.
  const top = AXIS + 17;
  const bot = z0;
  const bars = [
    ["frame-left", plan(u - 0.9, u + 0.9, cx - 13.5, cx - 11, 0.3), bot, top + 2.5 - bot],
    ["frame-right", plan(u - 0.9, u + 0.9, cx + 11, cx + 13.5, 0.3), bot, top + 2.5 - bot],
    ["frame-top", plan(u - 0.9, u + 0.9, cx - 11, cx + 11, 0.3), top, 2.5],
    ["frame-foot", plan(u - 0.9, u + 0.9, cx - 11, cx + 11, 0.3), bot, AXIS - 17 - bot],
  ];
  for (const [name, p, z, hh] of bars)
    slab(
      part,
      `${part}.${name}`,
      p,
      z,
      hh,
      { tone: "mid" },
      {
        bevel: 0.2,
        material: "black-plastic",
        ...extra,
      },
    );
  const glass = plan(u - 0.3, u + 0.3, cx - 11, cx + 11, 0);
  slab(
    part,
    `${part}.window`,
    glass,
    AXIS - 17,
    34,
    { tone: "hi" },
    {
      bevel: 0,
      steps: 1,
      material: "lamp-glass",
      ...extra,
    },
  );
  // The gauze: a 2 cm square of fine wire mesh with a cross of thicker wires, held flat against the
  // window on the lamp's side, its centre on the axis when it is coaxial.
  const gx = cx;
  const face = u - 0.3;
  const plate = plan(face - 0.4, face, gx - 5, gx + 5, 0);
  const g = (a, b) => path3([W(face - 0.45, ...a), W(face - 0.45, ...b)]);
  const mesh = [-4, -3, -2, -1, 1, 2, 3, 4]
    .flatMap((d) => [
      g([gx + d, AXIS - 5], [gx + d, AXIS + 5]),
      g([gx - 5, AXIS + d], [gx + 5, AXIS + d]),
    ])
    .join("");
  const edge = path3(
    [
      W(face - 0.45, gx - 5, AXIS - 5),
      W(face - 0.45, gx + 5, AXIS - 5),
      W(face - 0.45, gx + 5, AXIS + 5),
      W(face - 0.45, gx - 5, AXIS + 5),
    ],
    true,
  );
  const crossW = g([gx - 5, AXIS], [gx + 5, AXIS]) + g([gx, AXIS - 5], [gx, AXIS + 5]);
  R.put({
    name: `${part}.gauze`,
    at: W(face - 0.2, gx, AXIS),
    svg:
      `<g data-material="steel">` +
      Ln(mesh, { tone: "lo" }) +
      Ln(edge, { tone: "mid" }) +
      Ln(crossW, { tone: "hi" }) +
      `</g>`,
    slot: "gauze",
    part,
    piece: part,
    move: moveOf(part),
    shapes: [R.solid(A.slab(plate, AXIS - 5, 10, { name: `${part}.gauze` }, 1))],
  });
  return { face: face - 0.45, gx };
})();

// The lens: a biconvex glass disc 4.0 cm across, in a black ring on a chrome rod. Its axis lies
// along the bench.
const LENS = (() => {
  const part = "lens";
  const u = uOf(REST.lens);
  const s = saddle(part, part, u);
  const cx = -6;
  rod(part, part, s, AXIS - 16);
  // The jaw at the rod's top: a black block with a groove the glass's rim stands in, a screw
  // either side to grip it.
  const jaw = plan(u - 4, u + 4, cx - 3.4, cx + 3.4, 0.6);
  slab(
    part,
    `${part}.jaw`,
    jaw,
    AXIS - 16,
    5.6,
    { tone: "mid" },
    {
      bevel: 0.4,
      material: "black-plastic",
      extra: Dots([at(W(u - 2.6, cx + 3.4, AXIS - 12.4)), at(W(u + 2.6, cx + 3.4, AXIS - 12.4))], {
        size: 0.45,
        tone: "lo",
      }),
      slot: part,
      slotPart: part,
    },
  );
  const F = G.frameAlong(W(u - 2.4, cx, AXIS), ALONG);
  // The glass: thicker at the middle than at the rim, both faces curved.
  const glass = [
    [-0.6, 0.4],
    [0.2, 6, 1],
    [1.2, 9.6, 1],
    [2.4, 10.4],
    [3.6, 9.6, 1],
    [4.6, 6, 1],
    [5.4, 0.4],
  ];
  // A diverging lens to stand in its place: thick at the rim, thin in the middle. Seen from the
  // front the hollow is a dish let into the glass, darkest near the rim, where the face is
  // steepest. The app puts it in the glass's slot; it is not on this bench at rest, so
  // the audit is run on it in the convex lens's place with --concave.
  const rim = [
    [-0.8, 10],
    [-0.4, 10.4],
    [5.2, 10.4],
    [5.6, 10],
  ];
  const DEEP = 2.2; // how far the middle of each face is below its edge
  const dish = (r) => {
    const s = 5.6 - DEEP * (1 - (r / 9) ** 2);
    return path3(
      Array.from({ length: 48 }, (_, i) => G.pointOf(F, s, r, (i / 48) * 2 * Math.PI)),
      true,
    );
  };
  const front = (r) => {
    const s = -0.8 + DEEP * (1 - (r / 9) ** 2);
    return path3(
      Array.from({ length: 48 }, (_, i) => G.pointOf(F, s, r, (i / 48) * 2 * Math.PI)),
      true,
    );
  };
  const seen = G.dot3(ALONG, V) > 0 ? dish : front;
  const concave =
    `<g data-material="glass">` +
    S(G.solidOf(rim, F, P, { steps: 40 }), { tone: "hi" }) +
    // The near side of the dish faces away from the light, and its floor catches it.
    `<path class="iso-shade" data-shade="2" d="${seen(9)}"/>` +
    `<path class="iso-shade" data-shade="1" d="${seen(7)}"/>` +
    `<path class="iso-top" d="${seen(4.6)}"/>` +
    Ln(seen(9), { tone: "mid" }) +
    `</g>`;
  put(
    part,
    `${part}.glass`,
    G.pointOf(F, 2.4, 0, 0),
    CONCAVE
      ? concave
      : `<g data-material="glass">` +
          S(G.solidOf(glass, F, P, { steps: 40 }), { tone: "hi" }) +
          `</g>`,
    [A.solid(F, CONCAVE ? rim : glass, { name: `${part}.glass` })],
    { slot: part, slotPart: part },
  );
  return { u, cx, concave };
})();

// The screen: white card in a black frame on a chrome rod, its face toward the lens.
const SCREEN = (() => {
  const part = "screen";
  const u = uOf(REST.screen);
  const s = saddle(part, part, u);
  const cx = -6;
  rod(part, part, s, AXIS - 27);
  const half = 25; // the card is 10 cm high
  const wide = 20;
  const frame = plan(u - 0.6, u + 2.4, cx - wide - 2, cx + wide + 2, 0.4);
  slab(
    part,
    `${part}.frame`,
    frame,
    AXIS - half - 2,
    2 * half + 4,
    { tone: "mid" },
    {
      bevel: 0.4,
      material: "black-plastic",
      slot: part,
      slotPart: part,
    },
  );
  const card = plan(u - 1.2, u - 0.6, cx - wide, cx + wide, 0.2);
  slab(
    part,
    `${part}.card`,
    card,
    AXIS - half,
    2 * half,
    { tone: "hi" },
    {
      bevel: 0,
      steps: 1,
      material: "screen-white",
      slot: part,
      slotPart: part,
    },
  );
  return { u, cx, face: u - 1.25, half, wide };
})();

/** An optical pin upright in a cork on a rod: the cork and rod are one slot, the pin another. */
function pinStand(part) {
  const u = uOf(REST[part]);
  const s = saddle(part, part, u);
  const cx = -6;
  rod(part, part, s, AXIS - 34);
  const [wx, wy] = W(u, cx, 0);
  const corkTop = AXIS - 24;
  put(
    part,
    `${part}.cork`,
    [wx, wy, AXIS - 29],
    `<g data-material="cork">` +
      S(k.cylinder(wx, wy, 5.2, AXIS - 34, 10, P, 22, 0.6), { tone: "mid" }) +
      `</g>`,
    [A.cylinder(wx, wy, 5.2, AXIS - 34, 10, { name: `${part}.cork` })],
    { slot: part, slotPart: part },
  );
  // The pin: a steel shaft 6 cm long with a round head hidden in the cork and a point at the top.
  // Its head and most of its length are in the cork; what stands above it is drawn.
  const F = G.frameAlong([wx, wy, corkTop], [0, 0, 1]);
  const pin = [
    [0, 0.34],
    [20.6, 0.34],
    [24, 0.02],
  ];
  R.put({
    name: `${part}.needle`,
    at: [wx, wy, AXIS - 10],
    svg:
      `<g data-material="steel">` + S(G.solidOf(pin, F, P, { steps: 8 }), { tone: "hi" }) + `</g>`,
    slot: `${part}-needle`,
    part,
    piece: part,
    move: moveOf(part),
    shapes: [R.solid(A.solid(F, pin, { name: `${part}.needle` }))],
  });
  return { u, tip: [wx, wy, AXIS] };
}
const PIN_O = pinStand("pin-object");
const PIN_S = pinStand("pin-search");

// ---------- settle, then write the items ----------
A.settle(R, P);
R.items.sort((a, b) => a.key - b.key);
if (process.argv.includes("--sizes"))
  console.log(
    R.items
      .map((i) => [i.svg.length, i.name])
      .sort((a, b) => b[0] - a[0])
      .slice(0, 14),
  );

const pt = (p) => at(p).map(round);
const vec = (d) => k.axisVector(P, d).map((v) => round(v * 1000) / 1000);

const MATERIAL = {
  bench: "bench-wood",
  rule: "cast-iron",
  raybox: "aluminium",
  lens: "aluminium",
  screen: "aluminium",
  "pin-object": "aluminium",
  "pin-search": "aluminium",
};

/** One decimal of a drawing unit is finer than a pixel at any zoom the lab offers. */
const tidy = (svg) => svg.replace(/(\d+\.\d)\d+/g, "$1");
/**
 * Each piece's way out on a part card's "taken apart" view, in the world, as the part really comes
 * apart: the rod lifts out of its saddle's socket and what it carries with it, the thumb screw
 * unscrews backwards, the glass comes out of its ring toward the viewer, the card slides up out
 * of its frame, the pin pulls up out of its cork and the gauze forward off its window.
 */
function cardMove(name) {
  const [part, piece] = name.split(".");
  if (piece === "lock") return [-8, 0, 0];
  if (piece === "saddle" || piece === "index" || piece === "socket") return [0, 0, 0];
  if (part === "rule") {
    if (piece.startsWith("foot")) return [0, 0, -8];
    if (piece.startsWith("screw")) return [0, 0, -14];
    if (piece === "scale") return [10, 0, 4];
    if (piece.startsWith("stop")) return [0, 0, 6];
    return [0, 0, 0];
  }
  const up = 10;
  if (piece === "glass") return [14, 0, up];
  if (piece === "card") return [0, 0, up + 18];
  if (piece === "needle") return [0, 0, up + 16];
  if (piece === "gauze") return [6, 0, up];
  return [0, 0, up];
}

/**
 * The card is where the app draws the image; the stop at the near end of the bed is drawn over
 * the holders, which can come up to it.
 */
const TAGS = {
  "screen.card": "card",
  "lens.glass": "glass",
  [`rule.stop-${NEARER < 0 ? 0 : 1}`]: "over",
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
const VB = A.cameraBasis(P).V;
const apartOut = Object.fromEntries(
  ORDER.map((piece) => [piece, { by: vec(MOVES[piece]), lift: round(G.dot3(MOVES[piece], VB)) }]),
);
const restAt = Object.fromEntries(Object.entries(REST).map(([p, m]) => [p, m]));
const letters = {
  rule: pt(W(BED.u1 - 30, FOOT.x1 + 14, 0)),
  raybox: pt(W(uOf(REST.raybox) - 12, -14, AXIS + 24)),
  lens: pt(W(LENS.u, LENS.cx, AXIS + 24)),
  screen: pt(W(SCREEN.u, SCREEN.cx, AXIS + SCREEN.half + 10)),
  "pin-object": pt(W(PIN_O.u, -6, AXIS + 12)),
  "pin-search": pt(W(PIN_S.u, -6, AXIS + 12)),
};

const ts = `// Generated by packages/apparatus/figures/converging-lens/build.mjs from the Anatomy kit. Do not
// edit: change build.mjs and run it again (\`node build.mjs --audit\` must pass).

export type LensArtPart = "bench" | "rule" | "raybox" | "lens" | "screen" | "pin-object" | "pin-search";
export type LensArtSlot = "raybox" | "gauze" | "lens" | "screen" | "pin-object" | "pin-object-needle" | "pin-search" | "pin-search-needle";

/** One drawn item, in painter's order. \`slot\` marks a piece the app moves along the bench. */
export interface LensArtItem {
  part: LensArtPart;
  slot?: LensArtSlot;
  /** "card": the screen's card, where the image is drawn; "glass": the lens's own; "over": drawn over the holders. */
  tag?: "card" | "glass" | "over";
  /** Its way out on a part card's taken-apart view, on screen. */
  card?: [number, number];
  /** Its painter's key at rest: larger is drawn later. */
  key: number;
  svg: string;
}

export const LENS_ART = {
  width: ${WIDTH},
  height: ${HEIGHT},
  /** Each part's real material (packages/ui materials.css); its pieces name their own. */
  materials: ${JSON.stringify(MATERIAL)} as Record<LensArtPart, string | undefined>,
  /** Where each holder stands in the drawing, m along the scale. */
  rest: ${JSON.stringify(restAt)} as Record<Exclude<LensArtPart, "bench" | "rule">, number>,
  /** The way along the scale on screen, per metre. */
  perMetre: ${JSON.stringify(vec(mul(ALONG, PER_M)))} as [number, number],
  /** The way up on screen, per metre (the gauze and the pins' tips). */
  upPerMetre: ${JSON.stringify(vec([0, 0, PER_M]))} as [number, number],
  /** 1 when a holder further along the scale is nearer the viewer (drawn later), else −1. */
  nearer: ${NEARER},
  /** The scale's 0 and 100 cm marks, along the line the holders' index points travel. */
  scale: { zero: ${JSON.stringify(pt(W(ZERO_U, SAD.x1 + 9.5, RAIL_Z + 0.8)))}, end: ${JSON.stringify(pt(W(-ZERO_U, SAD.x1 + 9.5, RAIL_Z + 0.8)))} },
  /** Each holder's centre mark at rest: the index tongue's point. */
  marks: ${JSON.stringify(Object.fromEntries(MOVABLE.map((p) => [p, pt(W(uOf(REST[p]), SAD.x1 + 9.5, RAIL_Z + 0.8))])))} as Record<string, [number, number]>,
  /** The screen's face toward the lens at rest: its centre on the axis, and screen units per metre across it and up it. */
  screenFace: {
    centre: ${JSON.stringify(pt(W(SCREEN.face, SCREEN.cx, AXIS)))} as [number, number],
    across: ${JSON.stringify(vec([PER_M, 0, 0]))} as [number, number],
    up: ${JSON.stringify(vec([0, 0, PER_M]))} as [number, number],
    /** Half the card's height and half its width, m. */
    half: ${SCREEN.half / PER_M},
    wide: ${SCREEN.wide / PER_M},
  },
  /** The gauze's centre and the lens's centre at rest, on the axis. */
  gauze: ${JSON.stringify(pt(W(RAY.face + 1.25, RAY.gx, AXIS)))} as [number, number],
  lensCentre: ${JSON.stringify(pt(W(LENS.u, LENS.cx, AXIS)))} as [number, number],
  /** Each pin's tip at rest, on the axis. */
  tips: { "pin-object": ${JSON.stringify(pt(PIN_O.tip))}, "pin-search": ${JSON.stringify(pt(PIN_S.tip))} } as Record<"pin-object" | "pin-search", [number, number]>,
  letters: ${JSON.stringify(letters)} as Record<string, [number, number]>,
  /** Each part's box in the drawing [x0, y0, x1, y1], at rest, for close-ups and part cards. */
  boxes: ${JSON.stringify(boxes)} as Record<string, [number, number, number, number]>,
  apart: {
    order: ${JSON.stringify(ORDER)},
    stagger: ${STAGGER},
    out: ${JSON.stringify(apartOut)} as Record<string, { by: [number, number]; lift: number }>,
  },
  items: ${JSON.stringify(items)} as LensArtItem[],
} as const;

/** A diverging lens's glass, for the slot of the one tagged "glass": thick at its rim, hollow in the middle. */
export const CONCAVE_GLASS = ${JSON.stringify(tidy(LENS.concave))};
`;
if (!CONCAVE) writeFileSync(join(HERE, "..", "..", "src", "converging-lens-art.ts"), ts);

// A page to look at.
const body = R.items
  .map(
    (item) =>
      `<g class="it" data-name="${item.name}" data-material="${MATERIAL[item.part] ?? ""}">${item.svg}</g>`,
  )
  .join("");
const MATERIALS_CSS = readFileSync(
  join(HERE, "..", "..", "..", "ui", "src", "materials.css"),
  "utf8",
).replace(
  /:root:not\(\[data-colour="line"\]\)/,
  process.argv.includes("--line") ? ".never" : ":root",
);
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: "The converging lens on an optical bench.",
  body: [body],
});
const page = k.pageHtml({
  title: "Converging lens",
  theme: THEME,
  body: `<style>${MATERIALS_CSS}</style>${k.plateHtml({ fig: "Fig 1", title: "Converging lens", hint: "", readout: "", body: `<div class="iso-stage">${svg}</div>` })}`,
  width: WIDTH + 60,
});
writeFileSync(
  join(HERE, THEME === "light" ? "converging-lens-light.html" : "converging-lens.html"),
  page,
);
console.log("wrote", `${(ts.length / 1024).toFixed(0)} KB art`, `${R.items.length} items`);

A.auditOrExit(R, P, {});
