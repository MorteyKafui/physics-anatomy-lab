// The magnet and coil, drawn with the Anatomy kit (../../kit): two benches under one camera.
//
//   push  a clear tube through a coil, a winder that draws a bar magnet along it by a thread
//   turn  a coil on a shaft between two magnets, with a handle: a simple generator
//
// Each has the same centre-zero meter. The magnets, the coils, the tube, the shaft, the needle and the
// wires move or change size, so the live layer draws them.
//
//   node build.mjs --module   writes ../../src/magnet-and-coil/art.ts
//   bun page.ts               magnet-and-coil-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed" for every drawing
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as A from "../../kit/audit.mjs";
import { benchWith } from "../bench.mjs";
import { compactSvg } from "../compact-svg.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const AUDIT = process.argv.includes("--audit");

// ---------- world: 1 unit = 1 mm, z up; u to the screen's right (-y), x toward the viewer ----------
const W = (u, x, z) => [x, -u, z];
const plan = (u0, u1, x0, x1, r = 1) => ({ x: x0, y: -u1, w: x1 - x0, d: u1 - u0, r });
const TOP = plan(-198, 198, -78, 112, 2);
/** The tube's middle and the coil's, over the bench. */
const AXIS = 95;
const FLANGE = 26;
const TUBE = { r: 10.5, half: 152 };
const METER = { wide: 96, x0: 62, x1: 88, h: 80 };
const SWITCH = { u: -122, x: 74 };
const SPOOL = { u: 178, r: 11 };
/** The generator's shaft, and what holds it. */
const SHAFT = 72;

const FIT = [...k.boxCorners(TOP, -12, 0), W(-30, 0, AXIS + 38), W(30, 0, AXIS + 38)];
const CAMERA = { pad: 10, azimuth: 24, elevation: 28 };
const WIDTH = 760;
const HEIGHT = (() => {
  const trial = k.fitProjection(FIT, WIDTH, 2000, CAMERA);
  const ys = FIT.map((p) => k.iso(p, trial)[1]);
  return Math.ceil(Math.max(...ys) - Math.min(...ys) + 2 * CAMERA.pad);
})();
const P = k.fitProjection(FIT, WIDTH, HEIGHT, CAMERA);
const B = benchWith(P);
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const M = (material, svg) => `<g data-material="${material}">${svg}</g>`;
const UP = [0, 0, 1];
function drawing(name, draw) {
  const R = A.recorder(P, {});
  const put = (part, group, ref, svg, shapes) =>
    R.put({ name: part, at: ref, svg, shapes: shapes.map(R.solid), piece: group, part: group });
  const slab = (part, group, p, z, h, material, o = {}) =>
    put(
      part,
      group,
      [p.x + p.w / 2, p.y + p.d / 2, z + h / 2],
      M(
        material,
        S(k.slabOf(p, z, h, P, 3, o.bevel ?? 0.5), {
          tone: o.tone ?? "mid",
          inner: o.inner ?? "",
        }) + (o.extra ?? ""),
      ),
      [A.slab(p, z, h, { name: part, ground: o.ground ?? false }, 3)],
    );
  const turned = (part, group, from, axis, profile, material, o = {}) => {
    const F = G.frameAlong(from, axis);
    put(
      part,
      group,
      G.pointOf(F, (profile[0][0] + profile.at(-1)[0]) / 2, 0, 0),
      M(material, S(G.solidOf(profile, F, P, { steps: o.steps ?? 22 }), { tone: o.tone ?? "mid" })),
      [A.solid(F, profile, { name: part, ground: o.ground ?? false })],
    );
  };
  draw({ put, slab, turned });
  A.settle(R, P);
  if (AUDIT) {
    console.log(`-- ${name}`);
    A.auditOrExit(R, P, {});
  }
  const sorted = [...R.items].sort((a, b) => a.key - b.key);
  return compactSvg(
    sorted.map((i) => `<g class="mc-part" data-kind="${i.part}">${i.svg}</g>`).join(""),
  );
}

/** The meter's case and its terminals; its face is live. */
function meter({ slab, turned }, u) {
  const p = plan(u - METER.wide / 2, u + METER.wide / 2, METER.x0, METER.x1, 3);
  slab("meter.case", "meter", p, 0, METER.h, "black-plastic", {
    bevel: 1,
    inner: Ln(k.sideSeam(p, 6, P, 3), { tone: "faint" }),
  });
  for (const [i, side] of [-32, 32].entries())
    turned(
      `meter.post${i}`,
      "meter",
      W(u + side, METER.x0 + 10, METER.h),
      UP,
      [
        [0, 3.6],
        [6, 3.6],
        [6.8, 2.8],
      ],
      i ? "red-plastic" : "black-plastic",
      { steps: 18, tone: "hi" },
    );
}
function top({ slab }, shades) {
  const seams = [-40, 16, 70];
  slab("bench.top", "bench", TOP, -12, 12, "bench-wood", {
    tone: "lo",
    bevel: 1,
    ground: true,
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -12, 0, { along: "y", seed: 61 }) +
      B.wood(TOP, 0, { along: "y", seams, seed: 23, gap: 4.8 }) +
      Ln(seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      shades.map(([part, p, h]) => B.shade(part, p, 0, h, TOP)).join(""),
  });
}
const meterPlan = (u) => plan(u - METER.wide / 2, u + METER.wide / 2, METER.x0, METER.x1, 3);

const push = drawing("push", (d) => {
  const { slab, turned } = d;
  const cradle = plan(-20, 20, -20, 20, 2);
  const feet = [-140, 140].map((u) => plan(u - 14, u + 14, -20, 20, 2.5));
  const winder = plan(162, 194, -20, 20, 2.5);
  const base = plan(SWITCH.u - 34, SWITCH.u + 34, SWITCH.x - 13, SWITCH.x + 13, 2);
  top(d, [
    ["cradle", cradle, AXIS - FLANGE],
    ...feet.map((p, i) => [`tube${i}`, p, 60]),
    ["winder", winder, AXIS - SPOOL.r],
    ["meter", meterPlan(0), METER.h],
    ["switch", base, 8],
  ]);
  slab("coil.cradle", "coil", cradle, 0, AXIS - FLANGE, "box-wood", { bevel: 0.9 });
  for (const [i, p] of feet.entries()) {
    const u = i ? 140 : -140;
    slab(`tube.foot${i}`, "tube", p, 0, 6, "cast-iron", { bevel: 1 });
    slab(`tube.post${i}`, "tube", plan(u - 4, u + 4, -9, 9, 1), 6, AXIS - TUBE.r - 6, "aluminium", {
      bevel: 0.5,
    });
  }
  const box = AXIS - SPOOL.r - SPOOL.r;
  slab("winder.case", "winder", winder, 0, box, "black-plastic", {
    bevel: 1,
    inner: Ln(k.sideSeam(winder, 7, P, 3), { tone: "faint" }),
  });
  turned(
    "winder.spool",
    "winder",
    W(SPOOL.u, -9, AXIS - SPOOL.r),
    [1, 0, 0],
    [
      [0, SPOOL.r],
      [2, SPOOL.r],
      [2.2, SPOOL.r - 2],
      [15.8, SPOOL.r - 2],
      [16, SPOOL.r],
      [18, SPOOL.r],
    ],
    "brass",
    { steps: 30, tone: "hi" },
  );
  slab("switch.base", "switch", base, 0, 7, "box-wood", { bevel: 0.8 });
  for (const [i, u] of [SWITCH.u - 22, SWITCH.u + 22].entries())
    turned(
      `switch.post${i}`,
      "switch",
      W(u, SWITCH.x, 7),
      UP,
      [
        [0, 5],
        [8, 5],
        [9, 4],
      ],
      "brass",
      { steps: 20, tone: "hi" },
    );
  meter(d, 0);
});

const YOKE = plan(-60, 60, -52, 46, 2);
const TURN = { meter: 134 };
const turn = drawing("turn", (d) => {
  const { slab } = d;
  top(d, [
    ["yoke", YOKE, 70],
    ["meter", meterPlan(TURN.meter), METER.h],
  ]);
  slab("yoke.base", "field", YOKE, 0, 10, "cast-iron", { bevel: 1.2 });
  slab("yoke.back", "shaft", plan(-8, 8, -50, -44, 1), 10, SHAFT - 6, "brass", { bevel: 0.5 });
  slab("yoke.front", "shaft", plan(-8, 8, 38, 44, 1), 10, SHAFT - 6, "brass", { bevel: 0.5 });
  meter(d, TURN.meter);
});

const round = (key, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);
if (process.argv.includes("--module")) {
  const art = {
    width: WIDTH,
    height: HEIGHT,
    P,
    axis: AXIS,
    flange: FLANGE,
    tube: TUBE,
    spool: SPOOL,
    shaft: SHAFT,
    switchAt: [SWITCH.u, SWITCH.x, 15],
    meter: { ...METER, push: 0, turn: TURN.meter },
    push,
    turn,
  };
  const ts = `// Generated by packages/apparatus/figures/magnet-and-coil/build.mjs --module. Do not edit by hand.
// The bench, the stands, the meter and the winder. The physics is not here: the app takes it from
// @pa/physics.
export const COIL_ART = ${JSON.stringify(art, round)} as const;
`;
  writeFileSync(join(HERE, "../../src/magnet-and-coil/art.ts"), ts);
  console.log(`wrote art.ts ${(ts.length / 1024).toFixed(0)} KB, ${WIDTH} x ${HEIGHT}`);
}
