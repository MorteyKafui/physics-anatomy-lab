// The laser and slits on an optical bench, drawn with the Anatomy kit (../../kit): the lens
// practicals' own bench (a cast-iron bed on two feet with a boxwood metre scale along its front),
// and riding on it a school diode laser, a glass slide of slits in a black frame, and a white screen
// with a millimetre scale. A light meter's probe slides along the screen's top rail; its box, with a
// display, stands on the worktop.
//
//   node build.mjs --module   writes ../../src/laser-and-slits/art.ts
//   bun page.ts               laser-and-slits-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed"
//   ... --wide                the same with the grating's wide screen: art-wide.ts, and its own audit
//
// The figure does no physics. Where the screen and the probe stand, the light on the screen and the
// meter's number are drawn by the app (src/laser-and-slits/live.tsx) from packages/physics.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as A from "../../kit/audit.mjs";
import { benchWith } from "../bench.mjs";
import { compactSvg } from "../compact-svg.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
// A grating throws its light up to 20 cm to each side, so its screen is wide, and marked in centimetres.
const WIDE = process.argv.includes("--wide");

// ---------- world: 1 unit = 2 mm, z up ----------
// x runs toward the viewer (the front of the bench); y along the bench, so the screen's right is
// toward -y. Plans are written here in (u, x) with u = -y, "along the bench to the right".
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

// The slits stand at 12 cm on the scale; the screen is drawn at its nearest, 40 cm further on, and
// the app moves it from there.
const SLITS_M = 0.12;
const NEAR_M = 0.4;
const FAR_M = 0.85;
const uOf = (m) => ZERO_U + m * PER_M;
const U_LASER = uOf(0.012);
const U_SLITS = uOf(SLITS_M);
const U_SCREEN = uOf(SLITS_M + NEAR_M);
const U_FAR = uOf(SLITS_M + FAR_M);
const CX = -6; // the optical axis, across the bench

const FIT = [
  ...k.boxCorners(TOP, -TOP_H, 0),
  W(U_FAR, CX - 24, AXIS + 46),
  W(U_FAR, CX + 24, AXIS + 46),
  W(U_LASER, CX, AXIS + 24),
];
const CAMERA = { pad: 12, azimuth: 38, elevation: 28 };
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
const V = G.viewOf(P);
if (G.dot3(mul(ALONG, -1), V) <= 0) throw new Error("the screen's lit face is turned away");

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

// ---------- the holders ----------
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

const M = (material, svg) => `<g data-material="${material}">${svg}</g>`;
/** A turned part along the bench: its profile from u, on the axis unless told otherwise. */
function turned(part, name, u, x, z, profile, material, { steps = 22, tone = "mid" } = {}) {
  const F = G.frameAlong(W(u, x, z), ALONG);
  const mid = (profile[0][0] + profile.at(-1)[0]) / 2;
  put(
    part,
    name,
    G.pointOf(F, mid, 0, 0),
    M(material, S(G.solidOf(profile, F, P, { steps }), { tone })),
    [A.solid(F, profile, { name })],
  );
}

// ---------- the laser ----------
// A school diode laser: a finned aluminium body on a rod, a brass nose with the aperture at its
// front, a black end cap, and on its roof a toggle switch, a lamp that shows it is on, and the
// warning label every laser carries.
{
  const part = "laser";
  const s = saddle(part, part, U_LASER);
  rod(part, part, s, AXIS - 15);
  const deck = plan(U_LASER - 12, U_LASER + 12, CX - 7, CX + 7, 1);
  slab(
    part,
    "laser.cradle",
    deck,
    AXIS - 15,
    3,
    { tone: "mid" },
    { bevel: 0.4, material: "black-iron" },
  );
  const u0 = U_LASER - 27;
  const u1 = U_LASER + 25;
  const body = plan(u0, u1, CX - 12, CX + 12, 1.6);
  const z0 = AXIS - 12;
  const h = 24;
  const roof = z0 + h;
  // Cooling fins: grooves cut across the roof at the back, each from edge to edge.
  const fins = Array.from({ length: 6 }, (_, i) =>
    k.lineOnTop(
      W(u0 + 5 + i * 2.6, CX - 12, 0).slice(0, 2),
      W(u0 + 5 + i * 2.6, CX + 12, 0).slice(0, 2),
      roof,
      P,
    ),
  ).join("");
  slab(
    part,
    "laser.body",
    body,
    z0,
    h,
    { tone: "hi" },
    {
      bevel: 0.8,
      material: "aluminium",
      inner: Ln(k.sideSeam(body, z0 + 5, P, 3) + k.sideSeam(body, z0 + h - 5, P, 3), {
        tone: "faint",
      }),
      extra:
        B.brushed(plan(u0 + 21, u1 - 1, CX - 11, CX + 11), roof, {
          along: "y",
          seed: 5,
          gap: 2.6,
        }) +
        Ln(fins, { tone: "lo" }) +
        Dots(
          [
            [u1 - 3, CX - 9],
            [u1 - 3, CX + 9],
            [u0 + 3, CX - 9],
            [u0 + 3, CX + 9],
          ].map(([a, b]) => at(W(a, b, roof))),
          { size: 0.5, tone: "lo" },
        ),
    },
  );
  // The warning label: a yellow plate with the laser triangle and two printed lines.
  const plate = plan(u0 + 23, u0 + 37, CX - 8, CX + 2, 0.4);
  const tri = [
    W(u0 + 25, CX - 1, roof + 0.4),
    W(u0 + 29.6, CX - 1, roof + 0.4),
    W(u0 + 27.3, CX - 5.4, roof + 0.4),
  ];
  const rule = (x) => path3([W(u0 + 31, x, roof + 0.4), W(u0 + 35.5, x, roof + 0.4)]);
  slab(
    part,
    "laser.label",
    plate,
    roof,
    0.4,
    { tone: "hi", crease: "none" },
    {
      bevel: 0,
      steps: 2,
      extra:
        `<path class="ls-warn" d="${k.planOutline(plate, roof + 0.4, P, 2)}"/>` +
        `<path class="ls-warn-mark" d="${path3(tri, true)}"/>` +
        Ln(rule(CX - 4.6) + rule(CX - 3) + rule(CX - 1.4), { tone: "hi", free: true }),
    },
  );
  // The switch: a chrome bat on a black boss; and the lamp, lit by the app.
  const [sx, sy] = W(u1 - 9, CX - 3, 0);
  cyl(
    part,
    "laser.switch-boss",
    sx,
    sy,
    2.8,
    roof,
    1.6,
    { tone: "mid" },
    { steps: 18, material: "black-plastic" },
  );
  cyl(
    part,
    "laser.switch-bat",
    sx,
    sy,
    0.9,
    roof + 1.6,
    4.4,
    { tone: "hi" },
    { steps: 10, material: "chrome" },
  );
  const [lx, ly] = W(u1 - 9, CX + 5, 0);
  cyl(
    part,
    "laser.lamp-boss",
    lx,
    ly,
    2,
    roof,
    1,
    { tone: "mid" },
    { steps: 16, material: "chrome" },
  );
  put(
    part,
    "laser.lamp",
    [lx, ly, roof + 1.8],
    `<g class="ls-lamp" data-lamp>${S(k.cylinder(lx, ly, 1.3, roof + 1, 1.6, P, 14), { tone: "hi" })}</g>`,
    [A.cylinder(lx, ly, 1.3, roof + 1, 1.6, { name: "laser.lamp" })],
  );
  turned(
    part,
    "laser.nose",
    u1,
    CX,
    AXIS,
    [
      [0, 7],
      [3, 7],
      [3, 5.2],
      [8, 5.2],
      [9, 4.2],
    ],
    "brass",
  );
  turned(
    part,
    "laser.cap",
    u0 - 3,
    CX,
    AXIS,
    [
      [0, 8.4],
      [0.8, 9.2],
      [3, 9.2],
    ],
    "black-plastic",
  );
}
const NOSE_U = U_LASER + 25 + 9;

// ---------- the slide of slits ----------
// A blackened glass slide in a black frame on a rod, two spring clips on its face. The slits are
// scratched through the black: far too fine to see, so the app draws them wide.
const SLIDE = { half: 13, tall: 12 };
{
  const part = "slits";
  const s = saddle(part, part, U_SLITS);
  rod(part, part, s, AXIS - SLIDE.tall - 6);
  const foot = plan(U_SLITS - 3, U_SLITS + 3, CX - 5, CX + 5, 0.6);
  slab(
    part,
    "slits.foot",
    foot,
    AXIS - SLIDE.tall - 6,
    3.4,
    { tone: "mid" },
    { bevel: 0.4, material: "black-plastic" },
  );
  const frame = plan(
    U_SLITS - 0.6,
    U_SLITS + 1.8,
    CX - SLIDE.half - 2.6,
    CX + SLIDE.half + 2.6,
    0.4,
  );
  slab(
    part,
    "slits.frame",
    frame,
    AXIS - SLIDE.tall - 2.6,
    2 * SLIDE.tall + 5.2,
    { tone: "mid" },
    {
      bevel: 0.4,
      material: "black-iron",
    },
  );
  const slide = plan(U_SLITS - 1.2, U_SLITS - 0.6, CX - SLIDE.half, CX + SLIDE.half, 0.2);
  slab(
    part,
    "slits.slide",
    slide,
    AXIS - SLIDE.tall,
    2 * SLIDE.tall,
    { tone: "hi" },
    {
      bevel: 0,
      steps: 1,
      material: "black-plastic",
      extra: `<g data-slits></g>`,
    },
  );
  for (const [i, side] of [-1, 1].entries()) {
    const c = CX + side * (SLIDE.half - 2.6);
    const clip = plan(U_SLITS - 2, U_SLITS - 1.2, c - 1.3, c + 1.3, 0.2);
    slab(
      part,
      `slits.clip-${i}`,
      clip,
      AXIS + 3,
      SLIDE.tall - 1.4,
      { tone: "hi" },
      {
        bevel: 0,
        steps: 2,
        material: "chrome",
        extra: Dots([at(W(U_SLITS - 2, c, AXIS + SLIDE.tall - 1.4))], { size: 0.45, tone: "lo" }),
      },
    );
  }
}

// ---------- the screen, with the light meter's probe on its top rail ----------
const CARD = WIDE ? { half: 14, wide: 101 } : { half: 22, wide: 21 };
const FACE = U_SCREEN - 1.25;
{
  const part = "screen";
  const s = saddle(part, part, U_SCREEN);
  rod(part, part, s, AXIS - CARD.half - 2);
  const frame = plan(U_SCREEN - 0.6, U_SCREEN + 2.4, CX - CARD.wide - 2, CX + CARD.wide + 2, 0.4);
  slab(
    part,
    "screen.frame",
    frame,
    AXIS - CARD.half - 2,
    2 * CARD.half + 4,
    { tone: "mid" },
    {
      bevel: 0.4,
      material: "black-plastic",
    },
  );
  const card = plan(U_SCREEN - 1.2, U_SCREEN - 0.6, CX - CARD.wide, CX + CARD.wide, 0.2);
  // Printed on the card: millimetres along its foot, longer every 5 and longest every 10.
  const [minor, major] = [[], []];
  const foot = AXIS - (WIDE ? 7 : 11);
  const reach = WIDE ? 40 : 36; // half centimetres, or millimetres
  for (let mark = -reach; mark <= reach; mark++) {
    const x = CX - mark * (WIDE ? 2.5 : 0.5);
    const tall = mark % 10 === 0 ? 4.4 : mark % (WIDE ? 2 : 5) === 0 ? 3.2 : 1.8;
    (mark % 10 === 0 ? major : minor).push(path3([W(FACE, x, foot), W(FACE, x, foot - tall)]));
  }
  const base = path3([
    W(FACE, CX - (WIDE ? 100 : 18), foot),
    W(FACE, CX + (WIDE ? 100 : 18), foot),
  ]);
  slab(
    part,
    "screen.card",
    card,
    AXIS - CARD.half,
    2 * CARD.half,
    { tone: "hi" },
    {
      bevel: 0,
      steps: 1,
      material: "screen-white",
      extra:
        `<g class="ls-print">${Ln(minor.join(""), { tone: "lo", free: "end" })}${Ln(major.join("") + base, { tone: "mid", free: "end" })}</g>` +
        `<g data-light></g>`,
    },
  );
  // The rail the probe slides on, between two posts on the frame's top edge.
  const top = AXIS + CARD.half + 2;
  for (const [i, side] of [-1, 1].entries()) {
    const c = CX + side * (CARD.wide - 1);
    slab(
      part,
      `screen.post-${i}`,
      plan(U_SCREEN - 0.4, U_SCREEN + 2.2, c - 1.3, c + 1.3, 0.3),
      top,
      6,
      { tone: "mid" },
      {
        bevel: 0.3,
        material: "aluminium",
      },
    );
  }
  const rail = plan(
    U_SCREEN + 0.2,
    U_SCREEN + 1.6,
    CX - CARD.wide + 2.3,
    CX + CARD.wide - 2.3,
    0.2,
  );
  slab(
    part,
    "screen.rail",
    rail,
    top + 2.6,
    1.6,
    { tone: "hi" },
    { bevel: 0, steps: 2, material: "chrome" },
  );
}
// The probe: a black carriage round the rail, a thin arm down the card, and a round cell at its end
// just under the strip of light, its middle a white mark.
{
  const part = "meter";
  const extra = { slot: "probe" };
  const top = AXIS + CARD.half + 2;
  slab(
    part,
    "meter.carriage",
    plan(U_SCREEN - 3.6, U_SCREEN + 0.1, CX - 3, CX + 3, 0.5),
    top + 0.8,
    6,
    { tone: "mid" },
    {
      bevel: 0.4,
      material: "black-plastic",
      ...extra,
    },
  );
  slab(
    part,
    "meter.arm",
    plan(U_SCREEN - 2.6, U_SCREEN - 1.8, CX - 0.6, CX + 0.6, 0.1),
    AXIS + 7,
    CARD.half - 4.2,
    { tone: "hi" },
    {
      bevel: 0,
      steps: 2,
      material: "chrome",
      ...extra,
    },
  );
  const F = G.frameAlong(W(U_SCREEN - 1.5, CX, AXIS + 4.6), mul(ALONG, -1));
  const cell = [
    [0, 2.4],
    [1.8, 2.4],
  ];
  put(
    part,
    "meter.cell",
    G.pointOf(F, 1, 0, 0),
    M("black-plastic", S(G.solidOf(cell, F, P, { steps: 18 }), { tone: "mid" })),
    [A.solid(F, cell, { name: "meter.cell" })],
    extra,
  );
}
// The meter's box on the worktop, its display lying on top.
const BOX = { u0: 208, u1: 266, x0: 32, x1: 58, h: 12 };
{
  const part = "box";
  const p = plan(BOX.u0, BOX.u1, BOX.x0, BOX.x1, 2);
  slab(
    part,
    "box.case",
    p,
    0,
    BOX.h,
    { tone: "mid" },
    {
      bevel: 0.8,
      material: "black-plastic",
      under: B.shade(part, p, 0, BOX.h, TOP),
      inner: Ln(k.sideSeam(p, 5, P, 3), { tone: "faint" }),
    },
  );
  const win = plan(BOX.u0 + 5, BOX.u0 + 39, BOX.x0 + 5, BOX.x1 - 5, 0.6);
  slab(
    part,
    "box.window",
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
          planeMatrix(W(BOX.u0 + 36, BOX.x1 - 8.4, BOX.h + 0.4), [0, -1, 0], [1, 0, 0]),
          "100%",
          {
            size: 12,
            tone: "hi",
            anchor: "end",
          },
        )
        .replace("<text", "<text data-digits"),
    },
  );
  const [kx, ky] = W(BOX.u1 - 9, (BOX.x0 + BOX.x1) / 2, 0);
  cyl(
    part,
    "box.knob",
    kx,
    ky,
    5,
    BOX.h,
    4,
    { tone: "mid" },
    {
      steps: 26,
      material: "aluminium",
      extra: Ln(k.knurl(kx, ky, 5, BOX.h, BOX.h + 4, 28, P), { tone: "lo" }),
    },
  );
}

// ---------- settle, then write ----------
A.settle(R, P);
R.items.sort((a, b) => a.key - b.key);
// The app draws the light between the holders: past the slits it is in front of the screen and
// behind the slide; before them it is in front of the slide and behind the laser.
const RANK = { bench: 0, rule: 1, box: 2, screen: 3, meter: 4, slits: 6, laser: 8 };
const ordered = [...R.items].sort((a, b) => RANK[a.part] - RANK[b.part] || a.key - b.key);
const MATERIAL = {
  bench: "bench-wood",
  rule: "cast-iron",
  laser: "aluminium",
  slits: "aluminium",
  screen: "aluminium",
};
const group = (part, extra = "") =>
  `<g class="ls-part" data-piece="${part}"${extra}>` +
  ordered
    .filter((i) => i.part === part)
    .map(
      (i) =>
        `<g class="it"${MATERIAL[part] ? ` data-material="${MATERIAL[part]}"` : ""}>${i.svg}</g>`,
    )
    .join("") +
  `</g>`;
const rig =
  group("bench") +
  group("rule") +
  `<g data-lead></g>` +
  group("box") +
  `<g data-screen>${group("screen")}${group("meter", " data-probe")}</g>` +
  `<g data-beam="far"></g>` +
  group("slits") +
  `<g data-beam="near"></g>` +
  group("laser");
const LABEL =
  "A laser and slits on an optical bench. A finned aluminium laser with a brass nose stands at the left of a cast-iron bench with a boxwood metre scale. Its beam meets a black glass slide with fine slits in it, held in a frame, and past it a white screen with a millimetre scale. A light meter's probe hangs from a rail along the top of the screen, and the meter's box, with a display, stands on the worktop.";
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: LABEL,
  body: `<g class="ls-rig">${rig}</g>`,
  className: "ls-svg",
});

const round6 = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
const layout = {
  P,
  width: WIDTH,
  height: HEIGHT,
  perMetre: PER_M,
  axis: AXIS,
  cx: CX,
  /** Along the bench: the laser's aperture, the slits, and the screen's face as drawn. */
  nose: NOSE_U,
  slits: U_SLITS - 1.25,
  face: FACE,
  near: NEAR_M,
  far: FAR_M,
  slide: SLIDE,
  card: CARD,
  carriage: [U_SCREEN - 1.8, CX, AXIS + CARD.half + 8.8],
  box: [BOX.u0 + 6, BOX.x0, 7],
  anchors: {
    laser: [U_LASER, CX, AXIS + 12],
    slits: [U_SLITS, CX, AXIS + SLIDE.tall + 2.6],
    screen: [U_SCREEN, CX + CARD.wide, AXIS + CARD.half + 2],
    meter: [BOX.u1 - 22, BOX.x0 + 6, BOX.h],
    rule: [40, 12, BED.z1 + 1],
  },
};
const RAISED = {
  card: CARD,
  carriage: layout.carriage,
  anchor: layout.anchors.screen,
};
if (process.argv.includes("--module") && WIDE) {
  const ts = `// Generated by packages/apparatus/figures/laser-and-slits/build.mjs --module --wide. Do not edit by hand.
// The grating's wide screen, with the probe on its rail: it stands where the narrow one does (art.ts).
export const WIDE_SVG = ${JSON.stringify(compactSvg(group("screen") + group("meter", " data-probe")))};

export const WIDE_LAYOUT = ${JSON.stringify(RAISED, (key, v) => round6(v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "laser-and-slits", "art-wide.ts"), ts);
  console.log("wrote art-wide.ts", `${(ts.length / 1024).toFixed(0)} KB`);
} else if (process.argv.includes("--module")) {
  const ts = `// Generated by packages/apparatus/figures/laser-and-slits/build.mjs --module. Do not edit by hand.
// The bench's static drawing (the kit's audited items) and the layout the live layer needs. The
// physics is not here: the live layer takes it from @pa/physics. Points are [u, x, z]: along the
// bench to the right, toward the viewer, and up, in units of 2 mm.
export const LASER_SVG = ${JSON.stringify(compactSvg(svg))};

export const LASER_LAYOUT = ${JSON.stringify(layout, (key, v) => round6(v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "laser-and-slits", "art.ts"), ts);
  console.log("wrote art.ts", `${(ts.length / 1024).toFixed(0)} KB`, `${R.items.length} items`);
}
A.auditOrExit(R, P, {});
