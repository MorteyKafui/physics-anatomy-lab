// The circuit bench, drawn with the Anatomy kit (../../kit): a white circuit board on a wooden
// worktop, with a grid of brass posts, and the parts that bridge the gap from one post to the next.
// Each part is drawn on its own, once along the bench and once across it: the projection is affine,
// so the same drawing slides to any gap.
//
//   node build.mjs --module   writes ../../src/circuit-bench/art.ts
//   bun page.ts               circuit-bench-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed" for the board and for every part
//
// The figure does no physics. The filament's glow, the fuse's wire, the meters' numbers and the
// voltmeter's leads are drawn live.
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
const PITCH = 60;
const COLS = 5;
const ROWS = 4;
const uOf = (c) => (c - (COLS - 1) / 2) * PITCH;
const xOf = (r) => (r - (ROWS - 1) / 2) * PITCH;
const TOP = plan(-156, 236, -122, 126, 2);
const BOARD = plan(-140, 140, -110, 110, 4);
const BOARD_H = 8;
/** The top of a post, where a part's brass tabs rest. */
const POST = { r: 6, z: BOARD_H + 4, stud: 1.9 };
const VOLT = { u0: 154, u1: 224, x0: 34, x1: 92, h: 16 };

const FIT = [...k.boxCorners(TOP, -12, 0), W(uOf(4), xOf(0), 44), W(uOf(0), xOf(0), 44)];
const CAMERA = { pad: 10, azimuth: 27, elevation: 44 };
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

function planeMatrix(o, right, down) {
  const [O, R, D] = [at(o), at(add(o, right)), at(add(o, down))];
  const f = (v) => Math.round(v * 1000) / 1000;
  return `matrix(${f(R[0] - O[0])} ${f(R[1] - O[1])} ${f(D[0] - O[0])} ${f(D[1] - O[1])} ${f(O[0])} ${f(O[1])})`;
}

/** One drawing: its items settled into painter's order, audited, and joined. */
function drawing(name, draw) {
  const R = A.recorder(P, {});
  const put = (part, ref, svg, shapes) =>
    R.put({ name: part, at: ref, svg, shapes: shapes.map(R.solid), piece: name, part: name });
  const slab = (part, p, z, h, material, o = {}) =>
    put(
      part,
      [p.x + p.w / 2, p.y + p.d / 2, z + h / 2],
      (o.under ?? "") +
        M(
          material,
          S(k.slabOf(p, z, h, P, 3, o.bevel ?? 0.5), {
            tone: o.tone ?? "mid",
            inner: o.inner ?? "",
            ...(o.flat ? { crease: "none" } : {}),
          }) + (o.extra ?? ""),
        ),
      [A.slab(p, z, h, { name: part, ground: o.ground ?? false }, 3)],
    );
  const turned = (part, from, axis, profile, material, o = {}) => {
    const F = G.frameAlong(from, axis);
    put(
      part,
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
  return compactSvg(
    [...R.items]
      .sort((a, b) => a.key - b.key)
      .map((i) => i.svg)
      .join(""),
  );
}

// ---------- the worktop, the board and its posts ----------
const board = drawing("board", ({ slab, turned }) => {
  const seams = [-60, 0, 62];
  slab("bench.top", TOP, -12, 12, "bench-wood", {
    tone: "lo",
    bevel: 1,
    ground: true,
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -12, 0, { along: "y", seed: 21 }) +
      B.wood(TOP, 0, { along: "y", seams, seed: 53, gap: 4.8 }) +
      Ln(seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }),
  });
  slab("bench.board", BOARD, 0, BOARD_H, "board-white", {
    bevel: 0.8,
    under: B.shade("board", BOARD, 0, BOARD_H, TOP),
    inner: Ln(k.sideSeam(BOARD, 3, P, 3), { tone: "faint" }),
    extra: k.dotsSvg(
      [
        [-133, -103],
        [133, -103],
        [-133, 103],
        [133, 103],
      ].map(([u, x]) => at(W(u, x, BOARD_H))),
      { size: 1.1, tone: "hi" },
    ),
  });
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      turned(
        `post.${c}-${r}`,
        W(uOf(c), xOf(r), BOARD_H),
        UP,
        [
          [0, POST.r + 1.2],
          [1.4, POST.r + 1.2],
          [1.4, POST.r],
          [POST.z - BOARD_H, POST.r],
        ],
        "brass",
        { steps: 20 },
      );
});
/** The pin in the middle of a post, over the tabs that rest on it. */
const stud = drawing("stud", ({ turned }) =>
  turned(
    "stud",
    W(0, 0, POST.z),
    UP,
    [
      [0, POST.stud],
      [3.6, POST.stud],
      [4.4, 1.2],
    ],
    "brass",
    // On its own here; in the picture it stands on a post.
    { steps: 14, tone: "hi", ground: true },
  ),
);

// ---------- the parts ----------
const HALF = 23; // a carrier's half length: its tabs reach from here onto the posts
const FOOT = 6; // how tall a carrier is
const TAB = { from: 2.7, wide: 4.6, h: 1.4 };
/** A part's own frame: a along it, b across it, in the gap centred on the origin. */
const frameOf = (way) =>
  way === "h"
    ? {
        spot: (a, b, z) => W(a, b, z),
        box: (a0, a1, b0, b1, r) => plan(a0, a1, b0, b1, r),
        along: [0, -1, 0],
      }
    : {
        spot: (a, b, z) => W(b, a, z),
        box: (a0, a1, b0, b1, r) => plan(b0, b1, a0, a1, r),
        along: [1, 0, 0],
      };

function part(name, way, wide, draw, tall = FOOT) {
  const f = frameOf(way);
  return drawing(`${name}-${way}`, (d) => {
    const foot = f.box(-HALF, HALF, -wide, wide, 2.5);
    d.slab("carrier", foot, BOARD_H, tall, "black-plastic", {
      ground: true,
      bevel: 0.7,
      under: B.shade("part", foot, BOARD_H, tall + 6, BIG),
    });
    for (const s of [-1, 1]) {
      const [near, far] = [s * HALF, s * (PITCH / 2 - TAB.from)];
      d.slab(
        `tab${s}`,
        f.box(Math.min(near, far), Math.max(near, far), -TAB.wide / 2, TAB.wide / 2, 0.4),
        POST.z,
        TAB.h,
        "brass",
        { bevel: 0.2, tone: "hi" },
      );
    }
    draw?.({ ...d, ...f, z: BOARD_H + tall });
  });
}
const BIG = plan(-200, 200, -200, 200, 1);

/** Digits lie along the bench, whichever way the meter is turned. */
const digits = (z) =>
  k
    .faceTextSvg(planeMatrix(W(14.5, 4, z), [0, -1, 0], [1, 0, 0]), "0 mA", {
      size: 9,
      tone: "hi",
      anchor: "end",
    })
    .replace("<text", "<text data-digits");

const CELL = { half: 22, r: 7, up: 7.6 };
const cell = (way, back) =>
  part(back ? "cell-turned" : "cell", way, 10.5, ({ slab, turned, spot, box, along, z }) => {
    for (const s of [-1, 1])
      slab(
        `cell.end${s}`,
        box(Math.min(s * 22, s * 23), Math.max(s * 22, s * 23), -7, 7, 0.3),
        z,
        11,
        "black-plastic",
        { bevel: 0.2 },
      );
    const way1 = back ? along.map((v) => -v) : along;
    const from = (s) => spot((back ? 1 : -1) * (CELL.half - s), 0, z + CELL.up);
    turned(
      "cell.cap",
      from(0),
      way1,
      [
        [0, 2.6],
        [1.6, 2.6],
      ],
      "steel",
      { steps: 16, tone: "hi" },
    );
    turned(
      "cell.band",
      from(1.6),
      way1,
      [
        [0, 5.6],
        [0.6, CELL.r],
        [11, CELL.r],
      ],
      "brass",
      {
        steps: 26,
        tone: "hi",
      },
    );
    turned(
      "cell.jacket",
      from(12.6),
      way1,
      [
        [0, CELL.r],
        [30.8, CELL.r],
        [31.4, 5.4],
      ],
      "cell-jacket",
      { steps: 26, tone: "hi" },
    );
  });

const LAMP = { socket: 8, glass: 7.6 };
const lamp = (way) =>
  part("lamp", way, 11, ({ turned, spot, z }) => {
    turned(
      "lamp.socket",
      spot(0, 0, z),
      UP,
      [
        [0, 8.4],
        [2, 8.4],
        [2, 7],
        [8, 7],
      ],
      "brass",
      {
        steps: 24,
      },
    );
    turned(
      "lamp.screw",
      spot(0, 0, z + 8),
      UP,
      [
        [0, 5],
        [0.8, 5.4],
        [5, 5.4],
        [5, 4.6],
      ],
      "brass",
      {
        steps: 20,
        tone: "hi",
      },
    );
    const g = LAMP.glass;
    turned(
      "lamp.glass",
      spot(0, 0, z + 13),
      UP,
      [
        [0, 4.4],
        [1.6, 5, 1],
        [5, g - 0.5, 1],
        [8.4, g, 1],
        [12, g - 1, 1],
        [14.6, 4.6, 1],
        [16, 0.6],
      ],
      "glass",
      { steps: 30, tone: "hi" },
    );
  });

const resistor = (way) =>
  part("resistor", way, 9, ({ slab, turned, spot, box, along, z }) => {
    for (const s of [-1, 1])
      slab(`clip${s}`, box(s * 18 - 1, s * 18 + 1, -2.6, 2.6, 0.2), z, 8.6, "brass", {
        bevel: 0.2,
      });
    const mid = z + 5.8;
    for (const [n, a] of [
      ["left", -17],
      ["right", 13],
    ])
      turned(
        `lead-${n}`,
        spot(a, 0, mid),
        along,
        [
          [0, 0.8],
          [4, 0.8],
        ],
        "steel",
        { steps: 10 },
      );
    // The body in slices, so that each coloured band is a slice of its own.
    const cuts = [-13, -9, -6.6, -4, -1.6, 1, 3.4, 7, 9.4, 13];
    cuts.slice(0, -1).forEach((a, i) => {
      const long = cuts[i + 1] - a;
      const r = [4.9, 4.9, 4.3, 4.3, 4.3, 4.3, 4.3, 4.9, 4.9][i];
      const profile =
        i === 0
          ? [
              [0, 3],
              [1.4, r],
              [long, r],
            ]
          : i === 8
            ? [
                [0, r],
                [long - 1.4, r],
                [long, 3],
              ]
            : [
                [0, r],
                [long, r],
              ];
      const band = { 1: 0, 3: 1, 5: 2, 7: 3 }[i];
      turned(
        `body${i}`,
        spot(a, 0, mid),
        along,
        profile,
        band === undefined ? "ceramic" : `band-${band}`,
        {
          steps: 22,
        },
      );
    });
  });

const lever = (way, open) =>
  part(open ? "switch-open" : "switch-closed", way, 8.5, ({ slab, put, spot, box, along, z }) => {
    for (const [n, a] of [
      ["hinge", -15],
      ["jaw", 5],
    ])
      for (const s of [-1, 1])
        slab(
          `${n}${s}`,
          box(a - 2.2, a + 2.2, s * 1.95 - 0.6, s * 1.95 + 0.6, 0.2),
          z,
          9,
          "brass",
          {
            tone: "hi",
            bevel: 0.2,
          },
        );
    const angle = open ? (52 * Math.PI) / 180 : 0;
    const axis = along.map((v, i) => v * Math.cos(angle) + UP[i] * Math.sin(angle));
    const F = G.frameAlong(spot(-15, 0, z + 6.4), axis);
    const rod = [
      [0, 1.3],
      [23.6, 1.3],
    ];
    const grip = [
      [23.6, 1.6],
      [24.6, 2.5],
      [35, 2.5],
      [36, 1.6],
    ];
    put(
      "lever",
      G.pointOf(F, 16, 0, 0),
      M("brass", S(G.solidOf(rod, F, P, { steps: 14 }), { tone: "hi" })) +
        M("red-plastic", S(G.solidOf(grip, F, P, { steps: 16 }), { tone: "mid" })),
      [A.solid(F, rod, { name: "lever.rod" }), A.solid(F, grip, { name: "lever.grip" })],
    );
  });

const linkShadow = (way) => {
  const [a, w] = [PITCH / 2 - TAB.from, TAB.wide / 2];
  return compactSvg(B.shade("part", frameOf(way).box(-a, a, -w, w, 0.4), BOARD_H, 7, BIG));
};
/** A wire link; its bar's shadow lies on the board, under every item. */
const link = (way) =>
  linkShadow(way) +
  drawing(`link-${way}`, ({ slab }) => {
    const f = frameOf(way);
    const [a, w] = [PITCH / 2 - TAB.from, TAB.wide / 2];
    const foot = f.box(-9, 9, -5, 5, 1.5);
    slab("grip.foot", foot, BOARD_H, POST.z - BOARD_H, "black-plastic", {
      ground: true,
    });
    slab("bar", f.box(-a, a, -w, w, 0.4), POST.z, TAB.h, "brass", { bevel: 0.2, tone: "hi" });
    slab("grip", foot, POST.z + TAB.h, 3.4, "black-plastic", { bevel: 0.8 });
  });

const meter = (way) =>
  part(
    "ammeter",
    way,
    18,
    ({ slab, z }) =>
      slab("window", plan(-16.5, 16.5, -7.5, 7.5, 0.6), z, 0.4, "lcd", {
        flat: true,
        bevel: 0,
        tone: "hi",
        extra: digits(z + 0.4),
      }),
    11,
  );

const fuse = (way) =>
  part("fuse", way, 8, ({ slab, turned, spot, box, along, z }) => {
    for (const s of [-1, 1])
      slab(`clip${s}`, box(s * 13 - 2.4, s * 13 + 2.4, -3.4, 3.4, 0.3), z, 3, "steel", {
        bevel: 0.3,
      });
    const mid = z + 6.2;
    turned(
      "cap-left",
      spot(-16, 0, mid),
      along,
      [
        [0, 2.8],
        [0.4, 3.2],
        [6, 3.2],
      ],
      "steel",
      { tone: "hi" },
    );
    turned(
      "glass",
      spot(-10, 0, mid),
      along,
      [
        [0, 2.8],
        [20, 2.8],
      ],
      "glass",
      { tone: "hi" },
    );
    turned(
      "cap-right",
      spot(10, 0, mid),
      along,
      [
        [0, 3.2],
        [5.6, 3.2],
        [6, 2.8],
      ],
      "steel",
      { tone: "hi" },
    );
  });

const rheostat = (way) =>
  part("variable", way, 14, ({ turned, spot, z }) => {
    turned(
      "ring",
      spot(0, 0, z),
      UP,
      [
        [0, 12],
        [0.8, 12],
      ],
      "steel",
      { steps: 34, tone: "hi" },
    );
    turned(
      "knob",
      spot(0, 0, z + 0.8),
      UP,
      [
        [0, 9.4],
        [1.2, 9.4],
        [2, 8.2],
        [9, 7.6],
        [9.8, 6.8],
      ],
      "black-plastic",
      {
        steps: 28,
      },
    );
  });

/** Two clips that hold whatever is being tested. */
const holder = (what, way) =>
  part(what, way, 10, ({ slab, turned, spot, box, z }) => {
    for (const s of [-1, 1])
      slab(`clip${s}`, box(s * 16 - 3, s * 16 + 3, -4, 4, 0.4), z, 2.4, "steel", { bevel: 0.3 });
    if (what === "coin")
      turned(
        "coin",
        spot(0, 0, z + 2.4),
        UP,
        [
          [0, 14],
          [0.3, 14.4],
          [1.7, 14.4],
          [2, 14],
        ],
        "copper",
        {
          steps: 40,
          tone: "hi",
        },
      );
    else
      slab("strip", box(-20, 20, -5, 5, 0.6), z + 2.4, 2, "red-strip", {
        bevel: 0.3,
        tone: "hi",
      });
  });

const voltmeter = drawing("voltmeter", ({ slab, turned }) => {
  const p = plan(VOLT.u0, VOLT.u1, VOLT.x0, VOLT.x1, 2);
  slab("volt.case", p, 0, VOLT.h, "black-plastic", {
    ground: true,
    bevel: 0.8,
    under: B.shade("voltmeter", p, 0, VOLT.h, TOP),
    inner: Ln(k.sideSeam(p, 5, P, 3), { tone: "faint" }),
  });
  const z = VOLT.h + 0.4;
  slab(
    "volt.window",
    plan(VOLT.u0 + 6, VOLT.u1 - 6, VOLT.x1 - 29, VOLT.x1 - 7, 0.6),
    VOLT.h,
    0.4,
    "lcd",
    {
      flat: true,
      bevel: 0,
      tone: "hi",
      extra: k
        .faceTextSvg(
          planeMatrix(W(VOLT.u1 - 9, VOLT.x1 - 12.4, z), [0, -1, 0], [1, 0, 0]),
          "0.00 V",
          {
            size: 13,
            tone: "hi",
            anchor: "end",
          },
        )
        .replace("<text", "<text data-volts"),
    },
  );
  for (const [i, u] of [VOLT.u0 + 14, VOLT.u1 - 14].entries())
    turned(
      `volt.post${i}`,
      W(u, VOLT.x0 + 10, VOLT.h),
      UP,
      [
        [0, 3.8],
        [6, 3.8],
        [6.6, 3],
      ],
      i ? "black-plastic" : "red-plastic",
      { steps: 18, tone: "hi" },
    );
});

const both = (f, ...more) => ({ h: f("h", ...more), v: f("v", ...more) });
const parts = {
  cell: both((w) => cell(w, false)),
  cellTurned: both((w) => cell(w, true)),
  lamp: both(lamp),
  resistor: both(resistor),
  variable: both(rheostat),
  switchClosed: both((w) => lever(w, false)),
  switchOpen: both((w) => lever(w, true)),
  link: both(link),
  ammeter: both(meter),
  fuse: both(fuse),
  coin: both((w) => holder("coin", w)),
  plastic: both((w) => holder("plastic", w)),
};
const round = (key, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);
const art = {
  width: WIDTH,
  height: HEIGHT,
  P,
  cols: COLS,
  rows: ROWS,
  pitch: PITCH,
  top: BOARD_H,
  post: POST.z,
  z: { filament: BOARD_H + FOOT + 21, fuse: BOARD_H + FOOT + 6.2, knob: BOARD_H + FOOT + 10.6 },
  volt: { posts: [VOLT.u0 + 14, VOLT.u1 - 14], x: VOLT.x0 + 10, z: VOLT.h + 6 },
  board,
  stud,
  parts,
  voltmeter,
};
if (process.argv.includes("--module")) {
  const ts = `// Generated by packages/apparatus/figures/circuit-bench/build.mjs --module. Do not edit by hand.
// The board, and each part drawn along the bench ("h") and across it ("v"), centred on the origin: the
// live layer slides it to its gap. The physics is not here: the app takes it from @pa/physics.
export const CIRCUIT_ART = ${JSON.stringify(art, round)} as const;
`;
  writeFileSync(join(HERE, "../../src/circuit-bench/art.ts"), ts);
  console.log(`wrote art.ts ${(ts.length / 1024).toFixed(0)} KB, ${WIDTH} x ${HEIGHT}`);
}
