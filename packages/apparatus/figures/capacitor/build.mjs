// The capacitor, drawn with the Anatomy kit (../../kit), on two benches. On the first, two round metal
// plates stand on a rail with a millimetre scale, joined through a switch to a supply, with a voltmeter
// across them. On the second, a supply, a two-way switch, a resistor and an ammeter charge and empty a
// capacitor in a can.
//
//   node build.mjs --module   writes ../../src/capacitor/art.ts
//   bun page.ts               capacitor-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed" for every drawing
//
// The plates and what is between them change size, so the live layer draws them, with the wires.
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
const TOP = plan(-236, 236, -136, 136, 2);
const SUPPLY = { u0: -222, u1: -142, x0: -110, x1: -34, h: 44 };
const SWITCH = { u: -100, x: 74 };
const METER = { u0: 150, u1: 220, x0: 46, x1: 108, h: 17 };
/** The rail the plates stand on, and where the fixed one is. */
const RAIL = { u0: -20, u1: 128, half: 14, h: 9 };
const FIXED = 34;
/** On the second bench. */
const CHANGE = { u: -76, x: -62 };
const RESIST = { u: 26, x: -62 };
const AMPS = { u0: 128, u1: 194, x0: -96, x1: -40, h: 15 };
/** In front of the space between the resistor and the ammeter, so that it hides neither. */
const CAN = { u: 40, x: 56, r: 21, h: 78 };

const FIT = [...k.boxCorners(TOP, -12, 0), W(FIXED, -30, 252), W(FIXED + 50, 30, 252)];
const CAMERA = { pad: 10, azimuth: 20, elevation: 30 };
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
const M = (material, svg) => `<g data-material="${material}">${svg}</g>`;
const add = (a, b) => a.map((v, i) => v + b[i]);
const UP = [0, 0, 1];
const ALONG = [0, -1, 0];
function planeMatrix(o, right, down) {
  const [O, R, D] = [at(o), at(add(o, right)), at(add(o, down))];
  const f = (v) => Math.round(v * 1000) / 1000;
  return `matrix(${f(R[0] - O[0])} ${f(R[1] - O[1])} ${f(D[0] - O[0])} ${f(D[1] - O[1])} ${f(O[0])} ${f(O[1])})`;
}

/** One drawing: its items settled into painter's order, audited, and joined. */
function drawing(name, draw) {
  const R = A.recorder(P, {});
  const put = (part, group, ref, svg, shapes) =>
    R.put({ name: part, at: ref, svg, shapes: shapes.map(R.solid), piece: group, part: group });
  const slab = (part, p, z, h, material, o = {}) =>
    put(
      part,
      o.group ?? "bench",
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
  const turned = (part, from, axis, profile, material, o = {}) => {
    const F = G.frameAlong(from, axis);
    put(
      part,
      o.group ?? "bench",
      G.pointOf(F, (profile[0][0] + profile.at(-1)[0]) / 2, 0, 0),
      M(
        material,
        S(G.solidOf(profile, F, P, { steps: o.steps ?? 22 }), { tone: o.tone ?? "mid" }),
      ) + (o.extra ?? ""),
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
    sorted.map((i) => `<g class="cp-part" data-kind="${i.part}">${i.svg}</g>`).join(""),
  );
}

const terminal = ({ turned }, name, group, u, x, z, material) =>
  turned(
    name,
    W(u, x, z),
    UP,
    [
      [0, 3.6],
      [6, 3.6],
      [6.8, 2.8],
    ],
    material,
    { steps: 18, tone: "hi", group },
  );
/** A case with a window of digits, standing on the worktop. */
function box(d, name, m, first, digits, posts) {
  const p = plan(m.u0, m.u1, m.x0, m.x1, 2.5);
  d.slab(`${name}.case`, p, 0, m.h, "black-plastic", {
    bevel: 0.9,
    group: name,
    inner: Ln(k.sideSeam(p, 5, P, 3), { tone: "faint" }),
  });
  const win = plan(m.u0 + 6, m.u1 - 6, m.x1 - 30, m.x1 - 7, 0.6);
  d.slab(`${name}.window`, win, m.h, 0.5, "lcd", {
    tone: "hi",
    bevel: 0,
    group: name,
    extra: k
      .faceTextSvg(planeMatrix(W(m.u1 - 9, m.x1 - 12.6, m.h + 0.5), [0, -1, 0], [1, 0, 0]), first, {
        size: 13,
        tone: "hi",
        anchor: "end",
      })
      .replace("<text", `<text data-digits="${digits}"`),
  });
  for (const [i, [u, x]] of posts.entries())
    terminal(d, `${name}.post${i}`, name, u, x, m.h, i ? "black-plastic" : "red-plastic");
}
const POSTS = {
  supply: [
    [SUPPLY.u1 - 14, SUPPLY.x0 + 14],
    [SUPPLY.u0 + 14, SUPPLY.x0 + 14],
  ],
  meter: [
    [METER.u0 + 14, METER.x0 + 12],
    [METER.u1 - 14, METER.x0 + 12],
  ],
  amps: [
    [AMPS.u0 + 14, AMPS.x0 + 11],
    [AMPS.u1 - 14, AMPS.x0 + 11],
  ],
};
function worktop(d, casts) {
  const seams = [-68, 0, 68];
  d.slab("bench.top", TOP, -12, 12, "bench-wood", {
    tone: "lo",
    bevel: 1,
    ground: true,
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -12, 0, { along: "y", seed: 41 }) +
      B.wood(TOP, 0, { along: "y", seams, seed: 29, gap: 5.4 }) +
      Ln(seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      [SUPPLY, METER, ...casts]
        .map((m) => B.shade("case", plan(m.u0, m.u1, m.x0, m.x1, 2.5), 0, m.h, TOP))
        .join(""),
  });
  box(d, "supply", SUPPLY, "0 V", "supply", POSTS.supply);
  box(d, "voltmeter", METER, "0 V", "volts", POSTS.meter);
}

/** A lever between brass cheeks: closed along the bench, or lifted. */
function knife(d, name, { u, x }, open) {
  const base = plan(u - 40, u + 40, x - 9, x + 9, 2);
  d.slab(`${name}.base`, base, 0, 6, "black-plastic", { bevel: 0.7, group: name });
  for (const [n, a] of [
    ["hinge", -15],
    ["jaw", 4],
  ])
    for (const s of [-1, 1])
      d.slab(
        `${name}.${n}${s}`,
        plan(u + a - 2.2, u + a + 2.2, x + s * 1.95 - 0.6, x + s * 1.95 + 0.6, 0.2),
        6,
        9,
        "brass",
        { tone: "hi", bevel: 0.2, group: name },
      );
  const turn = open ? (52 * Math.PI) / 180 : 0;
  const axis = ALONG.map((v, i) => v * Math.cos(turn) + UP[i] * Math.sin(turn));
  lever(d, name, W(u - 15, x, 12.4), axis);
  for (const s of [-1, 1]) terminal(d, `${name}.end${s}`, name, u + s * 34, x, 6, "brass");
}
function lever(d, name, from, axis, long = 22.6) {
  const F = G.frameAlong(from, axis);
  const rod = [
    [0, 1.3],
    [long, 1.3],
  ];
  const grip = [
    [long, 1.6],
    [long + 1, 2.5],
    [long + 13, 2.5],
    [long + 14, 1.6],
  ];
  d.put(
    `${name}.lever`,
    name,
    G.pointOf(F, 16, 0, 0),
    M("brass", S(G.solidOf(rod, F, P, { steps: 14 }), { tone: "hi" })) +
      M("red-plastic", S(G.solidOf(grip, F, P, { steps: 16 }), { tone: "mid" })),
    [A.solid(F, rod, { name: `${name}.rod` }), A.solid(F, grip, { name: `${name}.grip` })],
  );
}

const benchPlates = drawing("plates", (d) => {
  const rail = plan(RAIL.u0, RAIL.u1, -RAIL.half, RAIL.half, 1.5);
  worktop(d, [{ u0: RAIL.u0, u1: RAIL.u1, x0: -RAIL.half, x1: RAIL.half, h: RAIL.h }]);
  const ticks = [];
  for (let u = FIXED; u <= RAIL.u1 - 8; u += 2) {
    const long = (u - FIXED) % 10 === 0 ? 9 : 5;
    ticks.push(k.lineOnTop([RAIL.half - long, -u], [RAIL.half, -u], RAIL.h, P));
  }
  d.slab("rail", rail, 0, RAIL.h, "rule", {
    group: "plates",
    bevel: 0.6,
    extra: Ln(ticks.join(""), { tone: "lo" }),
  });
});
const switches = {
  closed: drawing("switch closed", (d) => standalone(d, () => knife(d, "switch", SWITCH, false))),
  open: drawing("switch open", (d) => standalone(d, () => knife(d, "switch", SWITCH, true))),
};
/** A part drawn apart from the worktop it stands on. */
function standalone(d, draw) {
  const slab = d.slab;
  d.slab = (part, p, z, h, material, o = {}) =>
    slab(part, p, z, h, material, { ...o, ground: z === 0 });
  draw();
}

const benchCharging = drawing("charging", (d) => {
  worktop(d, [
    AMPS,
    { u0: RESIST.u - 27, u1: RESIST.u + 27, x0: RESIST.x - 9, x1: RESIST.x + 9, h: 14 },
    { u0: CAN.u - 27, u1: CAN.u + 27, x0: CAN.x - 25, x1: CAN.x + 25, h: CAN.h },
  ]);
  box(d, "ammeter", AMPS, "0 µA", "amps", POSTS.amps);
  // The resistor between two clips on its foot.
  const { u, x } = RESIST;
  d.slab("resistor.base", plan(u - 27, u + 27, x - 9, x + 9, 2), 0, 6, "black-plastic", {
    bevel: 0.7,
    group: "resistor",
  });
  for (const s of [-1, 1]) {
    d.slab(
      `resistor.clip${s}`,
      plan(u + s * 15 - 1, u + s * 15 + 1, x - 2.6, x + 2.6, 0.2),
      6,
      8.6,
      "brass",
      { bevel: 0.2, group: "resistor" },
    );
    terminal(d, `resistor.end${s}`, "resistor", u + s * 22, x, 6, "brass");
  }
  d.turned(
    "resistor.body",
    W(u - 14, x, 11.8),
    ALONG,
    [
      [0, 2.6],
      [1.6, 4.8],
      [6, 4.8],
      [7.4, 4.1],
      [20.6, 4.1],
      [22, 4.8],
      [26.4, 4.8],
      [28, 2.6],
    ],
    "box-wood",
    { group: "resistor" },
  );
  // The capacitor: a can in a sleeve, on a foot with a terminal at each side.
  const foot = plan(CAN.u - 38, CAN.u + 38, CAN.x - 25, CAN.x + 25, 3);
  d.slab("can.foot", foot, 0, 7, "black-plastic", { bevel: 0.8, group: "can" });
  d.turned(
    "can.sleeve",
    W(CAN.u, CAN.x, 7),
    UP,
    [
      [0, CAN.r - 1],
      [1.4, CAN.r],
      [CAN.h - 12, CAN.r],
      [CAN.h - 9, CAN.r - 1.4],
    ],
    "cell-jacket",
    { steps: 40, tone: "hi", group: "can" },
  );
  d.turned(
    "can.top",
    W(CAN.u, CAN.x, CAN.h - 2),
    UP,
    [
      [0, CAN.r - 1.6],
      [1.6, CAN.r - 1.6],
    ],
    "aluminium",
    { steps: 40, tone: "hi", group: "can" },
  );
  for (const s of [-1, 1])
    terminal(
      d,
      `can.end${s}`,
      "can",
      CAN.u + s * 31,
      CAN.x,
      7,
      s < 0 ? "red-plastic" : "black-plastic",
    );
});
/** The two-way switch: its lever lies one way to charge, the other to empty, or stands up. */
const changeover = (way) =>
  drawing(`change ${way}`, (d) =>
    standalone(d, () => {
      const { u, x } = CHANGE;
      d.slab("switch.base", plan(u - 57, u + 57, x - 9, x + 9, 2), 0, 6, "black-plastic", {
        bevel: 0.7,
        group: "switch",
      });
      for (const [n, a] of [
        ["left", -22],
        ["hinge", 0],
        ["right", 22],
      ])
        for (const s of [-1, 1])
          d.slab(
            `switch.${n}${s}`,
            plan(u + a - 2.2, u + a + 2.2, x + s * 1.95 - 0.6, x + s * 1.95 + 0.6, 0.2),
            6,
            9,
            "brass",
            { tone: "hi", bevel: 0.2, group: "switch" },
          );
      const angle = { charge: Math.PI, empty: 0, off: Math.PI / 2 }[way];
      const axis = ALONG.map((v, i) => v * Math.cos(angle) + UP[i] * Math.sin(angle));
      lever(d, "switch", W(u, x, 12.4), axis, 26);
      for (const s of [-1, 1]) terminal(d, `switch.end${s}`, "switch", u + s * 51, x, 6, "brass");
    }),
  );

/** What a plate stands on, about the origin: it slides along the rail. */
const foot = drawing("foot", (d) =>
  standalone(d, () => {
    d.slab("foot.block", plan(-9, 9, -20, 20, 2), 0, 14, "black-plastic", {
      bevel: 0.8,
      group: "plates",
    });
  }),
);

const round = (key, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);
if (process.argv.includes("--module")) {
  const top = (list, h) => list.map(([u, x]) => [u, x, h + 6]);
  const art = {
    width: WIDTH,
    height: HEIGHT,
    P,
    rail: RAIL.h,
    fixed: FIXED,
    /** Where wires end: [u, x, z]. */
    ends: {
      supply: top(POSTS.supply, SUPPLY.h),
      meter: top(POSTS.meter, METER.h),
      amps: top(POSTS.amps, AMPS.h),
      switch: [-1, 1].map((s) => [SWITCH.u + s * 34, SWITCH.x, 12]),
      change: [-1, 1].map((s) => [CHANGE.u + s * 51, CHANGE.x, 12]),
      pole: [CHANGE.u, CHANGE.x + 9, 5],
      resistor: [-1, 1].map((s) => [RESIST.u + s * 22, RESIST.x, 12]),
      can: [-1, 1].map((s) => [CAN.u + s * 31, CAN.x, 13]),
    },
    spots: {
      supply: [(SUPPLY.u0 + SUPPLY.u1) / 2, SUPPLY.x0 + 20, SUPPLY.h],
      voltmeter: [METER.u1 - 8, METER.x0 + 24, METER.h],
      ammeter: [AMPS.u1 - 8, AMPS.x0 + 20, AMPS.h],
      switch: [SWITCH.u, SWITCH.x, 18],
      change: [CHANGE.u, CHANGE.x, 20],
      resistor: [RESIST.u, RESIST.x, 18],
      can: [CAN.u, CAN.x, CAN.h],
    },
    benches: { plates: benchPlates, charging: benchCharging },
    switches,
    change: { charge: changeover("charge"), empty: changeover("empty"), off: changeover("off") },
    foot,
  };
  const ts = `// Generated by packages/apparatus/figures/capacitor/build.mjs --module. Do not edit by hand.
// The two benches, their switches each way, and the foot a plate slides on. The physics is not here:
// the app takes it from @pa/physics.
export const CAPACITOR_ART = ${JSON.stringify(art, round)} as const;
`;
  writeFileSync(join(HERE, "../../src/capacitor/art.ts"), ts);
  console.log(`wrote art.ts ${(ts.length / 1024).toFixed(0)} KB, ${WIDTH} x ${HEIGHT}`);
}
