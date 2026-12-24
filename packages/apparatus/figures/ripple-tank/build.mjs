// A ripple tank, drawn with the Anatomy kit (../../kit): a shallow white-floored tray of water on
// levelling feet, with foam round its edge to soak the waves up, a strip lamp behind it, a bridge with a
// motor, and the box that sets the motor's speed.
//
//   node build.mjs --module   writes ../../src/ripple-tank/art.ts
//   bun page.ts               ripple-tank-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed"
//
// The figure does no physics. The water is a picture behind this drawing, seen through a hole left in it.
// The bar and the dippers, what stands in the water and the cork are drawn by the app
// (src/ripple-tank/live.tsx), which knows where they are.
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

/** The water that is seen: 36 cm by 24 cm, from its middle; and how high its surface is. */
const WATER = { u: 180, x: 120, z: 30 };
/** The foam slopes from the water up to the tray's rails. */
const FOAM = { wide: 12, top: 35 };
const RAIL = { wide: 11, z: 11, top: 37 };
const OUT = { u: WATER.u + FOAM.wide + RAIL.wide, x: WATER.x + FOAM.wide + RAIL.wide };
const FEET = [-1, 1].flatMap((s) => [-1, 1].map((t) => [s * (OUT.u - 9), t * (OUT.x - 9)]));
/** The bridge stands on the two long rails, to the left of the bar it shakes; the motor sits on it. */
const BRIDGE = { u: -169, half: 5, z: 86, h: 8, post: 3.4, x: OUT.x - RAIL.wide / 2 };
const MOTOR = { r: 11, x0: -20, x1: 18 };
MOTOR.z = BRIDGE.z + BRIDGE.h + 2 + MOTOR.r;
/** Where the bar hangs, and the two threads it hangs by. */
const HANG = { u: -153, x: 74 };
const LAMP = { u: 96, x: -(OUT.x + 24), z: 46, deep: 9, h: 13 };
/** Behind the tank, where it takes no room from the water. */
const BOX = { u0: 108, u1: 200, x0: -(OUT.x + 47), x1: -(OUT.x + 11), h: 20 };
const TOP = plan(-212, 212, -(OUT.x + 54), OUT.x + 9, 2);
const TOP_H = 12;

const FIT = [
  ...k.boxCorners(TOP, -TOP_H, 0),
  W(0, LAMP.x - LAMP.deep, LAMP.z + LAMP.h),
  W(BRIDGE.u, -BRIDGE.x, BRIDGE.z + BRIDGE.h),
];
// From well above, so that the waves are seen from the side they are looked at in a laboratory.
const CAMERA = { pad: 8, azimuth: 0, elevation: 54 };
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
const path3 = (points, closed = false) => k.pathOf(points.map(at), closed);
const M = (material, svg) => `<g data-material="${material}">${svg}</g>`;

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
  { steps = 3, bevel = 0.5, extra = "", inner = "", under = "", ground, material, ...rest } = {},
) {
  const body = S(k.slabOf(p, z, h, P, steps, bevel), { ...style, inner }) + extra;
  return put(
    part,
    name,
    [p.x + p.w / 2, p.y + p.d / 2, z + h / 2],
    under + (material ? M(material, body) : body),
    [A.slab(p, z, h, { name, ground: Boolean(ground) }, steps)],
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
  { steps = 24, extra = "", under = "", material, ...rest } = {},
) {
  const [cx, cy] = W(u, x, 0);
  const body = S(k.cylinder(cx, cy, r, z, h, P, steps), style) + extra;
  return put(
    part,
    name,
    [cx, cy, z + h / 2],
    under + (material ? M(material, body) : body),
    [A.cylinder(cx, cy, r, z, h, { name })],
    rest,
  );
}
function turned(
  part,
  name,
  from,
  axis,
  profile,
  material,
  { steps = 30, tone = "mid", extra = "", ...rest } = {},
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
const tray = plan(-OUT.u, OUT.u, -OUT.x, OUT.x, 3);
const box = plan(BOX.u0, BOX.u1, BOX.x0, BOX.x1, 2);
{
  const seams = [-138, -66, 6, 78, 132];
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
        B.side(TOP, -TOP_H, 0, { along: "y", seed: 41 }) +
        B.wood(TOP, 0, { along: "y", seams, seed: 23, gap: 6.4 }) +
        Ln(planks, { tone: "faint" }) +
        // The tray stands clear of the worktop on its feet.
        B.shade("tank", tray, 0, 46, TOP, { touch: 0 }),
    },
  );
}

// ---------- the tray ----------
for (const [i, [u, x]] of FEET.entries()) {
  const [cx, cy] = W(u, x, 0);
  cyl("tank", `tank.foot-${i}`, u, x, 7, 0, 4, { tone: "mid" }, { material: "black-plastic" });
  cyl(
    "tank",
    `tank.screw-${i}`,
    u,
    x,
    5,
    4,
    RAIL.z - 4 - 0.2,
    { tone: "hi" },
    {
      material: "brass",
      extra: M("brass", Ln(k.knurl(cx, cy, 5, 4, RAIL.z - 0.2, 22, P), { tone: "lo" })),
    },
  );
}
const rails = [
  ["far", plan(-OUT.u, OUT.u, -OUT.x, -OUT.x + RAIL.wide, 1)],
  ["left", plan(-OUT.u, -OUT.u + RAIL.wide, -OUT.x + RAIL.wide, OUT.x - RAIL.wide, 0.6)],
  ["right", plan(OUT.u - RAIL.wide, OUT.u, -OUT.x + RAIL.wide, OUT.x - RAIL.wide, 0.6)],
  ["near", plan(-OUT.u, OUT.u, OUT.x - RAIL.wide, OUT.x, 1)],
];
for (const [name, p] of rails) {
  const near = name === "near";
  slab(
    "tank",
    `tank.${name}`,
    p,
    RAIL.z,
    RAIL.top - RAIL.z,
    { tone: "mid" },
    {
      bevel: 0.8,
      material: "aluminium",
      inner: near || name === "far" ? "" : Ln(k.sideSeam(p, RAIL.top - 6, P, 3), { tone: "faint" }),
      extra: Dots(
        (near || name === "far" ? [-1, 1] : []).map((s) =>
          at(W(s * (OUT.u - 5.5), (p.x + p.w / 2) * 1, RAIL.top)),
        ),
        { size: 0.9, tone: "lo" },
      ),
    },
  );
}
/** Four strips of foam, mitred, from the rails down into the water. */
{
  const [u, x, w] = [WATER.u, WATER.x, FOAM.wide];
  const rim = [
    [-u - w, -x - w],
    [u + w, -x - w],
    [u + w, x + w],
    [-u - w, x + w],
  ];
  const lip = [
    [-u, -x],
    [u, -x],
    [u, x],
    [-u, x],
  ];
  const sides = ["far", "right", "near", "left"];
  sides.forEach((side, i) => {
    const j = (i + 1) % 4;
    const face = [rim[i], rim[j]].map(([a, b]) => W(a, b, FOAM.top));
    face.push(...[lip[j], lip[i]].map(([a, b]) => W(a, b, WATER.z)));
    // Its cells: a steady scatter, thinning toward the water.
    const cells = [];
    for (let n = 0; n < (i % 2 ? 60 : 96); n++) {
      const along = (n * 0.618034) % 1;
      const down = ((n * 0.754877) % 1) * 0.86 + 0.06;
      const [a, b, c, d] = face;
      const mix = (p, q, t) => p.map((v, m) => v + (q[m] - v) * t);
      cells.push(at(mix(mix(a, b, 0.02 + along * 0.96), mix(d, c, 0.02 + along * 0.96), down)));
    }
    const mid = face.reduce((s, p) => s.map((v, m) => v + p[m] / 4), [0, 0, 0]);
    put(
      "tank",
      `tank.foam-${side}`,
      mid,
      `<path class="rk-foam" data-side="${side}" d="${path3(face, true)}"/>` +
        `<g class="rk-cells">${Dots(cells, { size: 0.55, tone: "lo" })}</g>`,
      [
        // The long two reach into the corners; the short two stand between them.
        A.slab(
          side === "left" || side === "right"
            ? plan(Math.min(rim[i][0], lip[i][0]), Math.max(rim[i][0], lip[i][0]), -x, x, 0)
            : plan(
                -u - w,
                u + w,
                Math.min(rim[i][1], lip[i][1]),
                Math.max(rim[i][1], lip[i][1]),
                0,
              ),
          WATER.z,
          FOAM.top - WATER.z,
          { name: `tank.foam-${side}`, ground: true },
          1,
        ),
      ],
    );
  });
}
/** A boxwood rule along the front of the near rail: centimetres from the left-hand end of the water. */
{
  const face = OUT.x + 1.6;
  const strip = plan(-WATER.u - 8, WATER.u + 8, OUT.x, face, 0.2);
  const [z0, z1] = [RAIL.z + 3, RAIL.top - 1];
  const [fine, bold] = [[], []];
  let words = "";
  for (let mm = 0; mm <= 2 * WATER.u; mm += 5) {
    const u = mm - WATER.u;
    const long = mm % 50 === 0 ? 9 : mm % 10 === 0 ? 6 : 3.4;
    (mm % 50 === 0 ? bold : fine).push(path3([W(u, face, z1), W(u, face, z1 - long)]));
    if (mm % 50 === 0) {
      const [x, y] = at(W(u, face, z0 + 2.6));
      words += `<text class="rk-rule" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${mm / 10}${mm === 350 ? " cm" : ""}</text>`;
    }
  }
  slab(
    "rule",
    "rule.strip",
    strip,
    z0,
    z1 - z0,
    { tone: "mid" },
    {
      steps: 1,
      bevel: 0,
      material: "rule",
      extra: Ln(fine.join(""), { tone: "lo" }) + Ln(bold.join(""), { tone: "mid" }) + words,
    },
  );
}

// ---------- the strip lamp ----------
for (const s of [-1, 1]) {
  const [u, x] = [s * (LAMP.u - 14), LAMP.x];
  cyl(
    "lamp",
    `lamp.foot${s}`,
    u,
    x,
    11,
    0,
    4,
    { tone: "mid" },
    {
      material: "cast-iron",
      under: B.shadeRound("lamp", x, -u, 11, 0, 20, TOP),
    },
  );
  cyl("lamp", `lamp.post${s}`, u, x, 2.6, 4, LAMP.z - 4, { tone: "hi" }, { material: "chrome" });
}
{
  const p = plan(-LAMP.u, LAMP.u, LAMP.x - LAMP.deep, LAMP.x + LAMP.deep, 2);
  const front = LAMP.x + LAMP.deep;
  const glow = [
    W(-LAMP.u + 7, front, LAMP.z + 2.4),
    W(LAMP.u - 7, front, LAMP.z + 2.4),
    W(LAMP.u - 7, front, LAMP.z + LAMP.h - 4),
    W(-LAMP.u + 7, front, LAMP.z + LAMP.h - 4),
  ];
  const fins = Array.from({ length: 23 }, (_, i) => {
    const u = -LAMP.u + 12 + (i * (2 * LAMP.u - 24)) / 22;
    return path3([W(u, LAMP.x - LAMP.deep + 1, LAMP.z + LAMP.h), W(u, front - 1, LAMP.z + LAMP.h)]);
  }).join("");
  slab(
    "lamp",
    "lamp.head",
    p,
    LAMP.z,
    LAMP.h,
    { tone: "mid" },
    {
      bevel: 0.8,
      material: "black-plastic",
      extra:
        M("black-plastic", Ln(fins, { tone: "lo" })) +
        `<path class="rk-glow" d="${path3(glow, true)}"/>`,
    },
  );
}

// ---------- the speed box ----------
{
  slab(
    "box",
    "box.case",
    box,
    0,
    BOX.h,
    { tone: "mid" },
    {
      bevel: 0.8,
      material: "black-iron",
      under: B.shade("box", box, 0, BOX.h, TOP),
      inner: Ln(k.sideSeam(box, 5, P, 3), { tone: "faint" }),
    },
  );
  const win = plan(BOX.u0 + 5, BOX.u0 + 66, BOX.x0 + 6, BOX.x1 - 5, 0.6);
  const [x, y] = at(W(BOX.u0 + 62, BOX.x1 - 9, BOX.h + 0.4));
  slab(
    "box",
    "box.window",
    win,
    BOX.h,
    0.4,
    { tone: "hi", crease: "none" },
    {
      bevel: 0,
      steps: 2,
      material: "lcd",
      extra: `<text class="rk-digits" data-digits="speed" x="${x.toFixed(1)}" y="${y.toFixed(1)}"></text>`,
    },
  );
  const [ku, kx] = [BOX.u1 - 13, (BOX.x0 + BOX.x1) / 2];
  const [cx, cy] = W(ku, kx, 0);
  cyl(
    "box",
    "box.knob",
    ku,
    kx,
    8,
    BOX.h,
    7,
    { tone: "mid" },
    {
      steps: 28,
      material: "aluminium",
      extra: M("aluminium", Ln(k.knurl(cx, cy, 8, BOX.h, BOX.h + 7, 34, P), { tone: "lo" })),
    },
  );
}

// ---------- the bridge and its motor, over the water ----------
for (const s of [-1, 1]) {
  const x = s * BRIDGE.x;
  cyl(
    "bridge",
    `bridge.nut${s}`,
    BRIDGE.u,
    x,
    5,
    RAIL.top,
    3,
    { tone: "mid" },
    { steps: 6, material: "brass" },
  );
  cyl(
    "bridge",
    `bridge.post${s}`,
    BRIDGE.u,
    x,
    BRIDGE.post,
    RAIL.top + 3,
    BRIDGE.z - RAIL.top - 3,
    { tone: "hi" },
    {
      material: "chrome",
    },
  );
}
{
  const p = plan(BRIDGE.u - BRIDGE.half, BRIDGE.u + BRIDGE.half, -BRIDGE.x - 5, BRIDGE.x + 5, 1);
  const [a, b] = [p.x + 12, p.x + p.w - 12];
  // Two arms reach out over the bar, which hangs from them.
  for (const s of [-1, 1])
    slab(
      "bridge",
      `bridge.arm${s}`,
      plan(BRIDGE.u + BRIDGE.half, HANG.u + 3, s * HANG.x - 4, s * HANG.x + 4, 0.6),
      BRIDGE.z + 1,
      3,
      { tone: "mid" },
      { bevel: 0.3, material: "aluminium" },
    );
  slab(
    "bridge",
    "bridge.beam",
    p,
    BRIDGE.z,
    BRIDGE.h,
    { tone: "mid" },
    {
      bevel: 0.6,
      material: "aluminium",
      extra:
        M(
          "aluminium",
          Ln(
            path3([
              [a, -BRIDGE.u, BRIDGE.z + BRIDGE.h],
              [-32, -BRIDGE.u, BRIDGE.z + BRIDGE.h],
            ]),
            {
              tone: "faint",
              free: true,
            },
          ) +
            Ln(
              path3([
                [32, -BRIDGE.u, BRIDGE.z + BRIDGE.h],
                [b, -BRIDGE.u, BRIDGE.z + BRIDGE.h],
              ]),
              {
                tone: "faint",
                free: true,
              },
            ),
        ) +
        Dots(
          [-1, 1].map((s) => at(W(BRIDGE.u, s * BRIDGE.x, BRIDGE.z + BRIDGE.h))),
          { size: 1.1, tone: "mid" },
        ),
    },
  );
  slab(
    "bridge",
    "bridge.saddle",
    plan(BRIDGE.u - 9, BRIDGE.u + 9, MOTOR.x0 + 4, MOTOR.x1 - 6, 0.6),
    BRIDGE.z + BRIDGE.h,
    2,
    { tone: "mid" },
    { bevel: 0.3, material: "black-plastic" },
  );
  const long = MOTOR.x1 - MOTOR.x0;
  turned(
    "bridge",
    "bridge.motor",
    W(BRIDGE.u, MOTOR.x0, MOTOR.z),
    [1, 0, 0],
    [
      [0, MOTOR.r - 3],
      [2, MOTOR.r - 1],
      [7, MOTOR.r - 1],
      [7, MOTOR.r],
      [long - 6, MOTOR.r],
      [long - 6, MOTOR.r - 1],
      [long - 1.5, MOTOR.r - 1],
      [long, MOTOR.r - 3],
    ],
    "red-plastic",
    { steps: 40 },
  );
}

// ---------- settle, then write ----------
A.settle(R, P);
const ordered = [...R.items].sort((a, b) => a.key - b.key);
const one = (i) =>
  `<g class="it rk-part" data-piece="${i.part}"${i.part === "bench" ? ' data-material="bench-wood"' : ""}>${i.svg}</g>`;
const some = (...parts) =>
  ordered
    .filter((i) => parts.includes(i.part))
    .map(one)
    .join("");
// Where the water is seen: a hole in all that lies under it, for the picture behind.
const [left, top] = at(W(-WATER.u, -WATER.x, WATER.z));
const [right, bottom] = at(W(WATER.u, WATER.x, WATER.z));
const n1 = (v) => v.toFixed(1);
const hole = `M0 0H${WIDTH}V${HEIGHT}H0ZM${n1(left)} ${n1(top)}V${n1(bottom)}H${n1(right)}V${n1(top)}Z`;
const rig =
  `<defs><clipPath id="rk-hole"><path clip-rule="evenodd" d="${hole}"/></clipPath></defs>` +
  `<g clip-path="url(#rk-hole)">${some("bench", "lamp", "tank", "rule", "box")}</g>` +
  // In the water, from the far side to the near one, then what moves it, then the bridge over all.
  `<g data-draw="water"></g>` +
  `<g class="rk-part" data-piece="maker" data-draw="maker"></g>` +
  some("bridge") +
  `<g class="rk-part" data-piece="bridge" data-draw="weight"></g>`;
const LABEL =
  "A ripple tank seen from the front and above: a shallow white tray of water on four brass feet, with grey foam round its edge, a strip lamp behind it, and a rule along its front. A red motor on a bridge at the left shakes the water, and a box behind it shows how many times a second.";
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: LABEL,
  body: `<g class="rk-rig">${rig}</g>`,
  className: "rk-svg",
});
const round6 = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
const layout = {
  P,
  width: WIDTH,
  height: HEIGHT,
  water: WATER,
  /** The same on the drawing: left, top, width and height. */
  seen: [left, top, right - left, bottom - top],
  bridge: { u: BRIDGE.u, z: BRIDGE.z, h: BRIDGE.h },
  hang: { ...HANG, z: BRIDGE.z + 1 },
  motor: { z: MOTOR.z, x: MOTOR.x1, r: MOTOR.r },
  anchors: {
    bridge: [BRIDGE.u, 0, MOTOR.z + MOTOR.r],
    tank: [OUT.u - 5, 70, RAIL.top],
    lamp: [-40, LAMP.x, LAMP.z + LAMP.h],
    box: [BOX.u1 - 13, (BOX.x0 + BOX.x1) / 2, BOX.h + 7],
  },
  /** The cable from the motor to the box, and the edge of the rail it lies on. */
  cable: { rail: [-OUT.x, RAIL.top], box: [BOX.u0, (BOX.x0 + BOX.x1) / 2 + 6, 8] },
};
if (process.argv.includes("--module")) {
  const ts = `// Generated by packages/apparatus/figures/ripple-tank/build.mjs --module. Do not edit by hand.
// The bench's static drawing (the kit's audited items) and the layout the live layer needs. The
// physics is not here: the app takes it from @pa/physics. Points are [u, x, z]: to the right, toward
// the viewer, and up, in mm from the middle of the water.
export const RIPPLE_SVG = ${JSON.stringify(compactSvg(svg))};

export const RIPPLE_LAYOUT = ${JSON.stringify(layout, (key, v) => round6(v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "ripple-tank", "art.ts"), ts);
  console.log("wrote art.ts", `${(ts.length / 1024).toFixed(0)} KB`, `${R.items.length} items`);
}
A.auditOrExit(R, P, {});
