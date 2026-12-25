// The A.C. circuit, drawn with the Anatomy kit (../../kit): a supply whose frequency is set by a dial, a
// resistor, a coil and a capacitor in a row, an ammeter, and an oscilloscope behind them. The coil and
// the capacitor are drawings of their own, because a circuit may be without them. What the screens
// show, the dial's pointer and the wires are drawn by the live layer.
//
//   node build.mjs --module   writes ../../src/ac-circuit/art.ts
//   bun page.ts               ac-circuit-light.html: the live figure, for its card picture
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
const TOP = plan(-195, 195, -92, 96, 2);
const SUPPLY = { u0: -186, u1: -74, x0: -74, x1: -26, h: 72 };
const SCOPE = { u0: -36, u1: 118, x0: -84, x1: -26, h: 112 };
/** The supply's terminals: the way back, and the way out at the far side of its dial. */
const POSTS = [-80, -180];
const AMPS = { u0: 128, u1: 188, x0: 6, x1: 66, h: 30 };
const RESIST = { u: -128, x: 46 };
const COIL = { u: -34, x: 46, r: 23, axis: 34 };
const CAN = { u: 62, x: 46, r: 17, h: 58 };
const ALONG = [0, -1, 0];

const FIT = [
  ...k.boxCorners(TOP, -12, 0),
  W(SCOPE.u0, SCOPE.x0, SCOPE.h + 4),
  W(SCOPE.u1, SCOPE.x0, SCOPE.h + 4),
];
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
    sorted.map((i) => `<g class="ac-part" data-kind="${i.part}">${i.svg}</g>`).join(""),
  );
}

function terminal(d, part, u, x, z, material) {
  d.turned(
    part,
    part.split(".")[0],
    W(u, x, z),
    UP,
    [
      [0, 3.4],
      [6, 3.4],
      [6.8, 2.6],
    ],
    material,
    { steps: 18, tone: "hi" },
  );
}
const box = (b) => plan(b.u0, b.u1, b.x0, b.x1, 3);
const foot = (at, half) => plan(at.u - half, at.u + half, at.x - 16, at.x + 16, 2.5);

const bench = drawing("bench", (d) => {
  const { slab, turned } = d;
  const seams = [-46, 6, 56];
  slab("bench.top", "bench", TOP, -12, 12, "bench-wood", {
    tone: "lo",
    bevel: 1,
    ground: true,
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -12, 0, { along: "y", seed: 61 }) +
      B.wood(TOP, 0, { along: "y", seams, seed: 31, gap: 4.8 }) +
      Ln(seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      B.shade("supply", box(SUPPLY), 0, SUPPLY.h, TOP) +
      B.shade("scope", box(SCOPE), 0, SCOPE.h, TOP) +
      B.shade("ammeter", box(AMPS), 0, AMPS.h, TOP) +
      B.shade("resistor", foot(RESIST, 34), 0, 14, TOP),
  });
  for (const [name, b, material] of [
    ["supply", SUPPLY, "black-plastic"],
    ["scope", SCOPE, "screen-white"],
  ])
    slab(`${name}.case`, name, box(b), 0, b.h, material, {
      bevel: 1.2,
      inner: Ln(k.sideSeam(box(b), 7, P, 3), { tone: "faint" }),
    });
  for (const [i, u] of POSTS.entries())
    terminal(
      d,
      `supply.post${i}`,
      u,
      SUPPLY.x1 - 10,
      SUPPLY.h,
      i ? "red-plastic" : "black-plastic",
    );
  slab("ammeter.case", "ammeter", box(AMPS), 0, AMPS.h, "black-plastic", {
    bevel: 1,
    inner: Ln(k.sideSeam(box(AMPS), 6, P, 3), { tone: "faint" }),
  });
  slab(
    "ammeter.window",
    "ammeter",
    plan(AMPS.u0 + 6, AMPS.u1 - 6, AMPS.x1 - 28, AMPS.x1 - 7, 0.6),
    AMPS.h,
    0.5,
    "lcd",
    { tone: "hi", bevel: 0 },
  );
  for (const [i, u] of [AMPS.u0 + 13, AMPS.u1 - 13].entries())
    terminal(d, `ammeter.post${i}`, u, AMPS.x0 + 11, AMPS.h, i ? "black-plastic" : "red-plastic");
  // The resistor between two clips on its foot.
  const { u, x } = RESIST;
  slab("resistor.foot", "resistor", foot(RESIST, 34), 0, 7, "box-wood", { bevel: 0.8 });
  for (const s of [-1, 1]) {
    slab(
      `resistor.clip${s}`,
      "resistor",
      plan(u + s * 17 - 1, u + s * 17 + 1, x - 3, x + 3, 0.2),
      7,
      9,
      "brass",
      { bevel: 0.2 },
    );
    terminal(d, `resistor.end${s}`, u + s * 27, x, 7, "brass");
  }
  turned(
    "resistor.body",
    "resistor",
    W(u - 16, x, 13),
    ALONG,
    [
      [0, 3],
      [1.8, 5.6],
      [7, 5.6],
      [8.4, 4.8],
      [23.6, 4.8],
      [25, 5.6],
      [30.2, 5.6],
      [32, 3],
    ],
    "enamel",
    { steps: 26 },
  );
});

/** A part drawn apart from the worktop it stands on. */
const alone = (name, draw) =>
  drawing(name, (d) =>
    draw({
      ...d,
      slab: (part, group, p, z, h, material, o = {}) =>
        d.slab(part, group, p, z, h, material, { ...o, ground: z === 0 }),
    }),
  );
const shadow = (name, p, h) => B.shade(name, p, 0, h, TOP);

const coil = alone("coil", (d) => {
  const { u, x, r, axis } = COIL;
  d.slab("coil.foot", "coil", foot(COIL, 42), 0, 7, "box-wood", { bevel: 0.8 });
  for (const s of [-1, 1]) terminal(d, `coil.end${s}`, u + s * 35, x, 7, "brass");
  for (const s of [-1, 1])
    d.slab(
      `coil.rest${s}`,
      "coil",
      plan(u + s * 20 - 2, u + s * 20 + 2, x - 10, x + 10, 0.5),
      7,
      axis - r - 7,
      "black-plastic",
      { bevel: 0.3 },
    );
  const flange = [
    [0, r],
    [3, r],
  ];
  d.turned("coil.near", "coil", W(u - 22, x, axis), ALONG, flange, "black-plastic", { steps: 44 });
  d.turned(
    "coil.wire",
    "coil",
    W(u - 19, x, axis),
    ALONG,
    Array.from({ length: 20 }, (_, i) => [
      [i * 1.9, r - 4.6],
      [i * 1.9 + 0.95, r - 3.6],
    ])
      .flat()
      .concat([[38, r - 4.6]]),
    "copper",
    { steps: 40, tone: "hi" },
  );
  d.turned("coil.far", "coil", W(u + 19, x, axis), ALONG, flange, "black-plastic", { steps: 44 });
});
const can = alone("can", (d) => {
  const { u, x, r, h } = CAN;
  d.slab("can.foot", "can", foot(CAN, 38), 0, 7, "box-wood", { bevel: 0.8 });
  d.turned(
    "can.sleeve",
    "can",
    W(u, x, 7),
    UP,
    [
      [0, r - 3],
      [1.4, r - 2],
      [h - 12, r - 2],
      [h - 9, r - 3.4],
    ],
    "cell-jacket",
    { steps: 40, tone: "hi" },
  );
  d.turned(
    "can.top",
    "can",
    W(u, x, h - 2),
    UP,
    [
      [0, r - 3.6],
      [1.6, r - 3.6],
    ],
    "aluminium",
    { steps: 40, tone: "hi" },
  );
  for (const s of [-1, 1]) terminal(d, `can.end${s}`, u + s * 30, x, 7, "brass");
});

const round = (key, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);
if (process.argv.includes("--module")) {
  const ends = ({ u, x }, off) => [-1, 1].map((s) => [u + s * off, x, 13]);
  const art = {
    width: WIDTH,
    height: HEIGHT,
    P,
    supply: SUPPLY,
    scope: SCOPE,
    ammeter: AMPS,
    ends: {
      supply: POSTS.map((u) => [u, SUPPLY.x1 - 10, SUPPLY.h + 6]),
      ammeter: [AMPS.u0 + 13, AMPS.u1 - 13].map((u) => [u, AMPS.x0 + 11, AMPS.h + 6]),
      resistor: ends(RESIST, 27),
      coil: ends(COIL, 35),
      can: ends(CAN, 30),
    },
    spots: {
      supply: [-160, SUPPLY.x0 + 20, SUPPLY.h],
      scope: [SCOPE.u1 - 16, SCOPE.x0 + 20, SCOPE.h],
      ammeter: [AMPS.u1 - 6, AMPS.x0 + 30, AMPS.h],
      resistor: [RESIST.u, RESIST.x, 20],
      coil: [COIL.u, COIL.x, COIL.axis + COIL.r],
      can: [CAN.u, CAN.x, CAN.h],
    },
    bench,
    coil: shadow("coil", foot(COIL, 42), 40) + coil,
    can: shadow("can", foot(CAN, 38), 50) + can,
  };
  const ts = `// Generated by packages/apparatus/figures/ac-circuit/build.mjs --module. Do not edit by hand.
// The bench with what always stands on it, and the coil and the capacitor apart. The physics is not
// here: the app takes it from @pa/physics.
export const AC_ART = ${JSON.stringify(art, round)} as const;
`;
  writeFileSync(join(HERE, "../../src/ac-circuit/art.ts"), ts);
  console.log(`wrote art.ts ${(ts.length / 1024).toFixed(0)} KB, ${WIDTH} x ${HEIGHT}`);
}
