// The Ohm's law and potentiometer practical on a laboratory bench, drawn with the Anatomy kit
// (`../../kit`), as the WASSCE guide sets it out: two dry cells in a holder, a plug key, the
// standard resistor R, a moving-coil ammeter and voltmeter, and the potentiometer: a metre of
// constantan wire stretched over a metre rule on a board, with its jockey. The student's leads,
// the needles, the key's plug and the jockey are drawn by the app (they move); this script draws
// everything else and fixes where those go.
//
//   node build.mjs            writes ../../src/ohms-law-art.ts and ohms-law.html (to look at)
//   node build.mjs --light    ohms-law-light.html too
//   node build.mjs --audit    must end "audit passed"
//
// The figure does no physics. The needles' positions, the jockey's place and whether the key is
// closed come from packages/experiments at run time.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as A from "../../kit/audit.mjs";
import { benchWith, solidOnly } from "../bench.mjs";
// The meters' scales come from the instruments the practical uses (AGENTS.md rule 1).
import { AMMETER, VOLTMETER } from "../../../instruments/src/catalogue.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const THEME = process.argv.includes("--light") ? "light" : "dark";

// ---------- world: 1 unit = 2 mm, z up ----------
// x runs toward the viewer (the front of the bench); y along the bench, so the screen's right is
// toward −y. Plans are written here in (u, x) with u = −y, "across the bench to the right".
const PER_M = 500;
const W = (u, x, z) => [x, -u, z];
const plan = (u0, u1, x0, x1, r = 1) => ({ x: x0, y: -u1, w: x1 - x0, d: u1 - u0, r });
const ACROSS = [0, -1, 0]; // the screen's right, in the world

// The worktop.
const TOP = plan(-300, 300, -150, 160, 2);
const TOP_H = 14;

// The potentiometer: a board at the front, the wire PQ along it over a metre rule.
const BOARD = { u0: -282, u1: 282, x0: 70, x1: 140, h: 8 };
const WIRE = { u0: -250, u1: 250, x: 92, z: 18, r: 0.6 };
const BLOCK = { w: 16, d: 30, h: 14 }; // brass end blocks, P and Q
const RULE = { x0: 112, x1: 130, h: 0.8 };

// The jockey at rest: in the middle of the wire, its knife edge on the wire.
const JOCKEY_U = 0;
const KNIFE_Z = WIRE.z + WIRE.r;

// The parts behind the board.
const CELLS = { u0: -236, u1: -136, x0: -96, x1: -52 }; // the holder
const CELL_R = 9;
const CELL_L = 31;
const KEY = { u0: -228, u1: -150, x0: 8, x1: 44 };
const RES = { u0: 4, u1: 84, x0: -94, x1: -54 };
const METER = { w: 74, d: 66, ledge: 16, low: 14, high: 46 };
const VOLT = { u: -66, x0: -122 };
const AMM = { u: 160, x0: -118 };

const FIT = [
  ...k.boxCorners(TOP, -TOP_H, 0),
  W(-300, -150, METER.high + 10),
  W(300, -150, METER.high + 10),
];
const CAMERA = { pad: 14, azimuth: 22, elevation: 38 };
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
const unit = (a) => mul(a, 1 / Math.hypot(...a));
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const round = (v) => Math.round(v * 100) / 100;
/** A transform that lays text on a plane: `right` along the baseline, `down` down the letters. */
function planeMatrix(o, right, down) {
  const O = at(o);
  const R = at(add(o, right));
  const D = at(add(o, down));
  const f = (v) => Math.round(v * 1000) / 1000;
  return `matrix(${f(R[0] - O[0])} ${f(R[1] - O[1])} ${f(D[0] - O[0])} ${f(D[1] - O[1])} ${f(O[0])} ${f(O[1])})`;
}
const path3 = (points, closed = false) => k.pathOf(points.map(at), closed);

// ---------- recorder ----------
// Taken apart: the cells lift out of their holder, the plug out of the key and the jockey off the
// wire, each a little after the one before. Everything else stays.
const PIECE = { cells: "cells", plug: "plug", jockey: "jockey" };
const MOVES = { cells: [0, 0, 40], plug: [0, 0, 36], jockey: [0, 0, 44] };
const ORDER = ["cells", "plug", "jockey"];
const STAGGER = 0.12;
const R = A.recorder(P, { order: ORDER, spring: { stagger: 0.035 } });
const pieceOf = (part) => PIECE[part] ?? "stand";
const moveOf = (part) => MOVES[pieceOf(part)] ?? [0, 0, 0];
function put(part, name, ref, svg, shapes, extra = {}) {
  return R.put({
    name,
    at: ref,
    svg,
    shapes: shapes.map(R.solid),
    part,
    piece: pieceOf(part),
    move: moveOf(part),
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
  { steps = 3, bevel = 0.5, extra = "", inner = "", under = "", ground = false } = {},
) {
  return put(
    part,
    name,
    [p.x + p.w / 2, p.y + p.d / 2, z + h / 2],
    under + S(k.slabOf(p, z, h, P, steps, bevel), { ...style, inner }) + extra,
    [A.slab(p, z, h, { name, ground }, steps)],
  );
}
function cyl(part, name, cx, cy, r, z, h, style, { steps = 24, extra = "" } = {}) {
  return put(
    part,
    name,
    [cx, cy, z + h / 2],
    S(k.cylinder(cx, cy, r, z, h, P, steps), style) + extra,
    [A.cylinder(cx, cy, r, z, h, { name })],
  );
}
function disc(part, name, F, s0, s1, r, style, { extra = "", inner = "" } = {}) {
  return put(
    part,
    name,
    G.pointOf(F, (s0 + s1) / 2, 0, 0),
    S(G.disc(s0, s1, r, F, P, { steps: r < 4 ? 16 : 28 }), { ...style, inner }) + extra,
    [A.disc(F, s0, s1, r, { name })],
  );
}
function prism(part, name, F, poly, s0, s1, style, { extra = "", ref } = {}) {
  return put(
    part,
    name,
    ref ?? G.pointOf(F, (s0 + s1) / 2, 0, 0),
    S(G.prismOf(F, poly, s0, s1, P), style) + extra,
    [A.prism(F, poly, s0, s1, { name })],
  );
}

/**
 * A terminal: a brass stud with a knurled insulated cap (red for +, black for −, brass for a
 * plain screw terminal). Returns the point a lead clips to, on top of the cap.
 */
function terminal(part, name, u, x, z, cap) {
  const [wx, wy] = W(u, x, 0);
  cyl(part, `${name}.stud`, wx, wy, 1.6, z, 3, { tone: "mid" }, { steps: 10 });
  const r = cap === "brass" ? 3.4 : 4.2;
  const h = cap === "brass" ? 4.2 : 6.4;
  put(
    part,
    `${name}.cap`,
    [wx, wy, z + 3 + h / 2],
    `<g data-material="${cap === "red" ? "red-plastic" : cap === "black" ? "black-plastic" : "brass"}">` +
      S(k.cylinder(wx, wy, r, z + 3, h, P, 16, 0.4), { tone: "mid" }) +
      Ln(k.knurl(wx, wy, r, z + 3.4, z + 3 + h - 0.6, 12, P), { tone: "lo" }) +
      `</g>`,
    [A.cylinder(wx, wy, r, z + 3, h, { name: `${name}.cap` })],
  );
  cyl(part, `${name}.post`, wx, wy, 1.2, z + 3 + h, 1.6, { tone: "mid" }, { steps: 12 });
  return [wx, wy, z + 3 + h + 1.6];
}

const terminals = {};

// ---------- the bench ----------
{
  const seams = [-60, 60];
  const planks = seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join("");
  const box = (o) => plan(o.u0, o.u1, o.x0, o.x1);
  slab(
    "bench",
    "stand.top",
    TOP,
    -TOP_H,
    TOP_H,
    { tone: "lo" },
    {
      bevel: 1,
      ground: true,
      inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
      extra:
        B.side(TOP, -TOP_H, 0, { along: "y", seed: 29 }) +
        B.wood(TOP, 0, { along: "y", seams, seed: 23, gap: 6 }) +
        Ln(planks, { tone: "faint" }) +
        // The shadows of everything that stands on the worktop.
        B.shade("wire", box(BOARD), 0, BOARD.h, TOP) +
        B.shade("cells", box(CELLS), 0, 26, TOP) +
        B.shade("key", box(KEY), 0, 14, TOP) +
        B.shade("resistor", box(RES), 0, 18, TOP) +
        [
          ["voltmeter", VOLT],
          ["ammeter", AMM],
        ]
          .map(([part, m]) =>
            B.shade(
              part,
              plan(m.u - METER.w / 2, m.u + METER.w / 2, m.x0, m.x0 + METER.d),
              0,
              METER.high,
              TOP,
            ),
          )
          .join(""),
    },
  );
}

// ---------- the potentiometer: board, rule, wire, end blocks ----------
{
  const b = plan(BOARD.u0, BOARD.u1, BOARD.x0, BOARD.x1, 1.5);
  slab(
    "wire",
    "wire.board",
    b,
    0,
    BOARD.h,
    { tone: "mid" },
    {
      steps: 3,
      bevel: 0.8,
      inner: Ln(k.sideSeam(b, BOARD.h / 2, P, 3), { tone: "faint" }),
      extra:
        B.wood(b, BOARD.h, { along: "y", seed: 31, gap: 4.4, knots: 0 }) +
        Dots(
          k.corners(b, 7).map(([x, y]) => at([x, y, BOARD.h])),
          { size: 0.45, tone: "lo" },
        ),
    },
  );
  // The metre rule let into the board: centimetre ticks, a longer one every 5 cm, numbers every 10.
  const rule = plan(WIRE.u0 - 6, WIRE.u1 + 6, RULE.x0, RULE.x1, 0.3);
  const minor = [];
  const major = [];
  for (let mm = 0; mm <= 1000; mm += 10) {
    const u = WIRE.u0 + mm / 2;
    const long = mm % 100 === 0 ? 7 : mm % 50 === 0 ? 5 : 3;
    (mm % 100 === 0 ? major : minor).push(
      k.segment(W(u, RULE.x0, BOARD.h + RULE.h), W(u, RULE.x0 + long, BOARD.h + RULE.h), P),
    );
  }
  const numbers = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
    .map((cm) =>
      k.faceTextSvg(
        planeMatrix(W(WIRE.u0 + cm * 5, RULE.x0 + 13.5, BOARD.h + RULE.h), [0, -1, 0], [1, 0, 0]),
        String(cm),
        { size: 4.2, tone: "mid", anchor: "middle" },
      ),
    )
    .join("");
  put(
    "wire",
    "wire.rule",
    W(0, (RULE.x0 + RULE.x1) / 2, BOARD.h + RULE.h / 2),
    `<g data-material="rule">` +
      S(k.slabOf(rule, BOARD.h, RULE.h, P, 2, 0), { tone: "hi", crease: "none" }) +
      Ln(minor.join(""), { tone: "lo", free: "end" }) +
      Ln(major.join(""), { tone: "mid", free: "end" }) +
      numbers +
      `</g>`,
    [A.slab(rule, BOARD.h, RULE.h, { name: "wire.rule" }, 2)],
  );
  // The end blocks, P on the left and Q on the right, each with its terminal screw and letter.
  for (const [end, u0] of [
    ["P", WIRE.u0 - BLOCK.w],
    ["Q", WIRE.u1],
  ]) {
    const p = plan(u0, u0 + BLOCK.w, WIRE.x - BLOCK.d / 2, WIRE.x + BLOCK.d / 2, 1);
    const cu = u0 + BLOCK.w / 2;
    put(
      "wire",
      `wire.block-${end}`,
      W(cu, WIRE.x, BOARD.h + BLOCK.h / 2),
      `<g data-material="brass">` +
        S(k.slabOf(p, BOARD.h, BLOCK.h, P, 3, 0.5), { tone: "mid" }) +
        Ln(k.ring(...W(cu, WIRE.x, 0).slice(0, 2), 1.4, BOARD.h + BLOCK.h, P, 14), {
          tone: "lo",
        }) +
        `</g>` +
        k.faceTextSvg(
          planeMatrix(W(cu, WIRE.x + 11, BOARD.h + BLOCK.h), [0, -1, 0], [1, 0, 0]),
          end,
          { size: 6, tone: "hi", anchor: "middle" },
        ),
      [A.slab(p, BOARD.h, BLOCK.h, { name: `wire.block-${end}` }, 3)],
    );
    terminals[`wire.${end}`] = terminal(
      "wire",
      `wire.terminal-${end}`,
      cu,
      WIRE.x - 8,
      BOARD.h + BLOCK.h,
      "brass",
    );
  }
  // The wire itself: a metre of bare constantan between the blocks, at their middle height.
  const F = G.frameAlong(W(WIRE.u0, WIRE.x, WIRE.z), ACROSS);
  put(
    "wire",
    "wire.constantan",
    W(0, WIRE.x, WIRE.z),
    `<g data-material="steel">` +
      S(G.disc(0, WIRE.u1 - WIRE.u0, WIRE.r, F, P), { tone: "hi" }) +
      `</g>`,
    [A.disc(F, 0, WIRE.u1 - WIRE.u0, WIRE.r, { name: "wire.constantan" })],
  );
}

// ---------- the jockey (drawn by the app, at PJ = 0.5 m here) ----------
const JOCKEY = (() => {
  // A brass knife edge in a black handle, with a terminal screw on top for its lead.
  const [wx, wy] = W(JOCKEY_U, WIRE.x, 0);
  const svg = [];
  const shapes = [];
  const knifeF = G.frameOf([wx, wy, KNIFE_Z], [0, -1, 0], [1, 0, 0], [0, 0, 1]);
  const blade = [
    [-0.4, 0],
    [0.4, 0],
    [2.6, 8],
    [-2.6, 8],
  ];
  svg.push(
    `<g data-material="brass">` + S(G.prismOf(knifeF, blade, -3, 3, P), { tone: "mid" }) + `</g>`,
  );
  shapes.push(A.prism(knifeF, blade, -3, 3, { name: "jockey.knife" }));
  const z0 = KNIFE_Z + 8;
  const handle = [
    [z0, 3.4],
    [z0 + 30, 4.2],
    [z0 + 33, 3.6],
    [z0 + 34, 2.6],
  ];
  const HF = G.frameAlong([wx, wy, 0], [0, 0, 1]);
  svg.push(
    `<g data-material="black-plastic">` +
      S(G.solidOf(handle, HF, P, { steps: 18 }), { tone: "mid" }) +
      Ln(
        [z0 + 8, z0 + 14, z0 + 20]
          .map((z) => G.arcOf(HF, z, 3.4 + (0.8 * (z - z0)) / 30, P))
          .join(""),
        {
          tone: "faint",
        },
      ) +
      `</g>`,
  );
  shapes.push(A.solid(HF, handle, { name: "jockey.handle" }));
  const topZ = z0 + 34;
  svg.push(
    `<g data-material="brass">` +
      S(k.cylinder(wx, wy, 1.3, topZ, 2.2, P, 12), { tone: "mid" }) +
      `</g>`,
  );
  shapes.push(A.cylinder(wx, wy, 1.3, topZ, 2.2, { name: "jockey.screw" }));
  return { svg: svg.join(""), shapes, top: [wx, wy, topZ + 2.2], tip: [wx, wy, KNIFE_Z] };
})();
R.put({
  name: "jockey",
  at: W(JOCKEY_U, WIRE.x, KNIFE_Z + 20),
  svg: JOCKEY.svg,
  slot: "jockey",
  part: "jockey",
  piece: pieceOf("jockey"),
  move: moveOf("jockey"),
  shapes: JOCKEY.shapes.map(R.solid),
});

// ---------- the dry cells in their holder ----------
{
  const holder = plan(CELLS.u0, CELLS.u1, CELLS.x0, CELLS.x1, 2);
  const cx = (CELLS.x0 + CELLS.x1) / 2;
  slab(
    "cells",
    "cells.holder",
    holder,
    0,
    5,
    { tone: "mid" },
    {
      bevel: 0.5,
      extra: Ln(k.planOutline(k.insetPlan(holder, 3), 5, P, 3), { tone: "lo" }),
    },
  );
  // End plates with the terminals: − on the left, + on the right.
  for (const [end, u0] of [
    ["-", CELLS.u0],
    ["+", CELLS.u1 - 7],
  ]) {
    const p = plan(u0, u0 + 7, CELLS.x0 + 4, CELLS.x1 - 4, 1);
    slab("cells", `cells.end${end}`, p, 5, 2 * CELL_R + 4, { tone: "mid" }, { bevel: 0.4 });
    terminals[`cell${end}`] = terminal(
      "cells",
      `cells.terminal${end}`,
      u0 + 3.5,
      cx,
      5 + 2 * CELL_R + 4,
      end === "+" ? "red" : "black",
    );
  }
  // Two cells end to end, lying in the cradle: a printed steel jacket, a brass cap at +.
  const gap = (CELLS.u1 - CELLS.u0 - 14 - 2 * CELL_L) / 3;
  for (let i = 0; i < 2; i++) {
    const u0 = CELLS.u0 + 7 + gap + i * (CELL_L + gap);
    const F = G.frameAlong(W(u0, cx, 5 + CELL_R), ACROSS);
    put(
      "cells",
      `cells.cell-${i}`,
      W(u0 + CELL_L / 2, cx, 5 + CELL_R),
      `<g data-material="cell-jacket">` +
        S(
          G.solidOf(
            [
              [0, CELL_R - 0.6],
              [0.6, CELL_R],
              [CELL_L - 0.6, CELL_R],
              [CELL_L, CELL_R - 0.6],
            ],
            F,
            P,
            { steps: 24 },
          ),
          {
            tone: "mid",
          },
        ) +
        Ln(G.arcOf(F, CELL_L * 0.32, CELL_R, P), { tone: "faint" }) +
        `</g>`,
      [
        A.solid(
          F,
          [
            [0, CELL_R - 0.6],
            [0.6, CELL_R],
            [CELL_L - 0.6, CELL_R],
            [CELL_L, CELL_R - 0.6],
          ],
          { name: `cells.cell-${i}` },
        ),
      ],
    );
    // The brass cap, touching the next part: the next cell or the + end plate.
    put(
      "cells",
      `cells.cap-${i}`,
      G.pointOf(F, CELL_L + gap / 2, 0, 0),
      `<g data-material="brass">` +
        S(G.disc(CELL_L, CELL_L + gap, 2.6, F, P, { steps: 16 }), { tone: "mid" }) +
        `</g>`,
      [A.disc(F, CELL_L, CELL_L + gap, 2.6, { name: `cells.cap-${i}` })],
    );
  }
}

// ---------- the plug key ----------
const PLUG = (() => {
  const base = plan(KEY.u0, KEY.u1, KEY.x0, KEY.x1, 2);
  const cx = (KEY.x0 + KEY.x1) / 2;
  const mid = (KEY.u0 + KEY.u1) / 2;
  slab(
    "key",
    "key.base",
    base,
    0,
    7,
    { tone: "mid" },
    {
      bevel: 0.6,
      extra: Dots(
        k.corners(base, 4).map(([x, y]) => at([x, y, 7])),
        { size: 0.4, tone: "lo" },
      ),
    },
  );
  // Two brass blocks with a tapered gap between them, where the plug goes.
  for (const [n, u0, u1] of [
    [1, KEY.u0 + 6, mid - 2.5],
    [2, mid + 2.5, KEY.u1 - 6],
  ]) {
    const p = plan(u0, u1, KEY.x0 + 6, KEY.x1 - 6, 1);
    put(
      "key",
      `key.block-${n}`,
      W((u0 + u1) / 2, cx, 7 + 5),
      `<g data-material="brass">` +
        S(k.slabOf(p, 7, 10, P, 3, 0.5), { tone: "mid" }) +
        B.brushed(p, 17, { along: "y", seed: 40 + n }) +
        `</g>`,
      [A.slab(p, 7, 10, { name: `key.block-${n}` }, 3)],
    );
    terminals[`key.${n}`] = terminal(
      "key",
      `key.terminal-${n}`,
      n === 1 ? u0 + 6 : u1 - 6,
      cx,
      17,
      "brass",
    );
  }
  // The plug: a brass taper in the gap with a black ebonite head. Drawn by the app, pushed in.
  const [px, py] = W(mid, cx, 0);
  const F = G.frameAlong([px, py, 0], [0, 0, 1]);
  const brass = [
    [8, 2.2],
    [17, 2.5],
  ];
  const head = [
    [17, 5.5],
    [24, 5.5],
    [27, 4.2],
    [28, 2.4],
  ];
  // The taper and the head are two items: the taper sits down in the gap, between the blocks,
  // and the head on top of them, so each is drawn in its own place in depth.
  R.put({
    name: "plug.taper",
    at: [px, py, 12],
    svg:
      `<g data-material="brass">` +
      S(G.solidOf(brass, F, P, { steps: 14 }), { tone: "mid" }) +
      `</g>`,
    slot: "plug",
    part: "plug",
    piece: pieceOf("plug"),
    move: moveOf("plug"),
    shapes: [R.solid(A.solid(F, brass, { name: "plug.taper" }))],
  });
  R.put({
    name: "plug.head",
    at: [px, py, 22],
    svg:
      `<g data-material="black-plastic">` +
      S(G.solidOf(head, F, P, { steps: 18 }), { tone: "mid" }) +
      Ln(k.knurl(px, py, 5.5, 18, 23.4, 10, P), { tone: "lo" }) +
      `</g>`,
    slot: "plug",
    part: "plug",
    piece: pieceOf("plug"),
    move: moveOf("plug"),
    shapes: [R.solid(A.solid(F, head, { name: "plug.head" }))],
  });
  return { at: [px, py, 28] };
})();

// ---------- the standard resistor R ----------
{
  const base = plan(RES.u0, RES.u1, RES.x0, RES.x1, 2);
  const cx = (RES.x0 + RES.x1) / 2;
  slab("resistor", "resistor.base", base, 0, 7, { tone: "mid" }, { bevel: 0.6 });
  // Two pillars carry a white ceramic former wound with resistance wire.
  const pillars = [RES.u0 + 8, RES.u1 - 8];
  for (const [i, u] of pillars.entries()) {
    const [wx, wy] = W(u, cx, 0);
    put(
      "resistor",
      `resistor.pillar-${i}`,
      [wx, wy, 7 + 9],
      `<g data-material="brass">` +
        S(k.cylinder(wx, wy, 3.2, 7, 18, P, 20), { tone: "mid" }) +
        `</g>`,
      [A.cylinder(wx, wy, 3.2, 7, 18, { name: `resistor.pillar-${i}` })],
    );
    terminals[`R.${i + 1}`] = terminal("resistor", `resistor.terminal-${i}`, u, cx, 25, "brass");
  }
  const F = G.frameAlong(W(pillars[0] + 3.2, cx, 16), ACROSS);
  const len = pillars[1] - pillars[0] - 6.4;
  const coil = k.coil(pillars[0] + 6, pillars[1] - 6, [-cx, 16], 5.4, 20, "y", P, 14);
  void coil;
  // The coil is wound along u (−y), so it is drawn by hand: a helix round the former.
  const V = G.viewOf(P);
  const front = [];
  const back = [];
  {
    const turns = 22;
    const steps = turns * 10;
    let run = [];
    let near = null;
    for (let i = 0; i <= steps; i++) {
      const s = (len * i) / steps;
      const a = (i / 10) * 2 * Math.PI;
      const p = G.pointOf(F, s, 5.6, a);
      const n = [
        Math.cos(a) * F.u[0] + Math.sin(a) * F.v[0],
        Math.cos(a) * F.u[1] + Math.sin(a) * F.v[1],
        Math.cos(a) * F.u[2] + Math.sin(a) * F.v[2],
      ];
      const isNear = n[0] * V[0] + n[1] * V[1] + n[2] * V[2] >= 0;
      if (near !== null && isNear !== near) {
        run.push(p);
        (near ? front : back).push(path3(run));
        run = [];
      }
      near = isNear;
      run.push(p);
    }
    (near ? front : back).push(path3(run));
  }
  put(
    "resistor",
    "resistor.former",
    G.pointOf(F, len / 2, 0, 0),
    `<g data-material="enamel">` +
      S(G.disc(0, len, 5.4, F, P), { tone: "hi" }) +
      `</g>` +
      `<g data-material="constantan">` +
      Ln(front.join(""), { tone: "mid" }) +
      `</g>`,
    [A.disc(F, 0, len, 5.4, { name: "resistor.former" })],
  );
  void back;
  // The value plate on the base, in front of the former.
  const label = plan(cx - 0 + RES.u0 + 26 - cx, RES.u1 - 26, RES.x1 - 8, RES.x1 - 2, 0.4);
  void label;
}

// ---------- the meters ----------
/**
 * A moving-coil meter in a black moulded case: a flat ledge at the front carrying the − and +
 * terminals, a sloped face behind it with the cream dial under glass, the anti-parallax mirror and
 * the zero adjuster. The needle is drawn by the app. Returns the dial's geometry for it.
 */
function meter(part, m, letter, spec, labelEvery) {
  const [s0, s1] = spec.scale;
  const n = Math.round((s1 - s0) / spec.resolution);
  const every = 10;
  const u0 = m.u - METER.w / 2;
  const xf = m.x0 + METER.d; // the front
  const xl = xf - METER.ledge; // where the ledge meets the face
  const xb = m.x0; // the back
  const F = G.frameOf(W(u0, 0, 0), ACROSS, [1, 0, 0], [0, 0, 1]);
  const poly = [
    [xb, 0],
    [xf, 0],
    [xf, METER.low],
    [xl, METER.low],
    [xb + 6, METER.high],
    [xb, METER.high],
  ];
  prism(
    part,
    `${part}.case`,
    F,
    poly,
    0,
    METER.w,
    { tone: "mid" },
    {
      ref: W(m.u, (xb + xf) / 2, METER.high / 2),
    },
  );
  // The face's own axes: across (to the right) and up the slope.
  const lo = W(m.u, xl, METER.low);
  const hi = W(m.u, xb + 6, METER.high);
  const slopeLen = Math.hypot(hi[0] - lo[0], hi[2] - lo[2]);
  const up = unit([hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]]);
  const normal = unit(cross(up, ACROSS));
  const onFace = (a, b, lift = 0) =>
    add(add(add(lo, mul(ACROSS, a)), mul(up, b)), mul(normal, lift));
  // The dial plate, slightly proud of the face.
  const dialF = G.frameOf(lo, normal, ACROSS, up);
  const dialPoly = [
    [-30, 4],
    [30, 4],
    [30, slopeLen - 4],
    [-30, slopeLen - 4],
  ];
  const pivot = onFace(0, 8, 0.8);
  const radius = 26;
  const a0 = (148 * Math.PI) / 180;
  const a1 = (32 * Math.PI) / 180;
  const dir = (a) => add(mul(ACROSS, Math.cos(a)), mul(up, Math.sin(a)));
  const ticks = { minor: [], major: [] };
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    const big = i % every === 0;
    const r0 = radius - (big ? 4 : 2.4);
    (big ? ticks.major : ticks.minor).push(
      path3([add(pivot, mul(dir(a), r0)), add(pivot, mul(dir(a), radius))]),
    );
  }
  // The anti-parallax mirror: a closed band under the scale.
  const arcPoints = (r) =>
    Array.from({ length: 33 }, (_, i) => add(pivot, mul(dir(a0 + ((a1 - a0) * i) / 32), r)));
  const band = (r0, r1) => path3([...arcPoints(r1), ...arcPoints(r0).reverse()], true);
  const arc = (r) =>
    path3(Array.from({ length: 33 }, (_, i) => add(pivot, mul(dir(a0 + ((a1 - a0) * i) / 32), r))));
  const places = Math.max(0, -Math.floor(Math.log10(labelEvery * spec.resolution) + 1e-9));
  const numbers = Array.from({ length: n / labelEvery + 1 }, (_, j) => {
    const i = j * labelEvery;
    const a = a0 + ((a1 - a0) * i) / n;
    const p = add(pivot, mul(dir(a), radius + 4.2));
    const value = s0 + i * spec.resolution;
    return k.faceTextSvg(
      planeMatrix(add(p, mul(up, -1.2)), ACROSS, mul(up, -1)),
      value === 0 ? "0" : value.toFixed(places),
      {
        size: 4,
        tone: "hi",
        anchor: "middle",
      },
    );
  }).join("");
  const bezel = [
    onFace(-31.5, 2.5, 0.85),
    onFace(31.5, 2.5, 0.85),
    onFace(31.5, slopeLen - 2.5, 0.85),
    onFace(-31.5, slopeLen - 2.5, 0.85),
  ];
  put(
    part,
    `${part}.dial`,
    onFace(0, slopeLen / 2, 0.4),
    `<g data-material="enamel">` +
      S(G.prismOf(dialF, dialPoly, 0, 0.8, P), { tone: "hi", flat: true }) +
      Ln(ticks.minor.join(""), { tone: "lo" }) +
      Ln(ticks.major.join(""), { tone: "mid" }) +
      Ln(arc(radius) + band(radius - 9, radius - 7), { tone: "lo" }) +
      numbers +
      k.faceTextSvg(planeMatrix(onFace(-21, 10, 0.8), ACROSS, mul(up, -1)), letter, {
        size: 7,
        tone: "hi",
        anchor: "middle",
      }) +
      `</g>` +
      Ln(path3(bezel, true), { tone: "lo" }) +
      Dots([at(pivot)], { size: 0.9, tone: "hi" }),
    [A.prism(dialF, dialPoly, 0, 0.8, { name: `${part}.dial` })],
  );
  // The zero adjuster: a slotted screw on the ledge's front edge of the face.
  const zF = G.frameAlong(onFace(22, 4, 0), normal);
  disc(
    part,
    `${part}.zero`,
    zF,
    0,
    1,
    2.2,
    { tone: "mid" },
    {
      extra: Ln(path3([onFace(20.6, 4, 1.05), onFace(23.4, 4, 1.05)]), { tone: "lo", free: true }),
    },
  );
  // Terminals on the ledge: − on the left, + on the right.
  const tx = (xf + xl) / 2;
  terminals[`${letter}-`] = terminal(part, `${part}.terminal-`, m.u - 24, tx, METER.low, "black");
  terminals[`${letter}+`] = terminal(part, `${part}.terminal+`, m.u + 24, tx, METER.low, "red");
  // The + and − moulded beside the terminals.
  const sign = (u, s) =>
    k.faceTextSvg(planeMatrix(W(u, tx + 5, METER.low), [0, -1, 0], [1, 0, 0]), s, {
      size: 5,
      tone: "faint",
      anchor: "middle",
    });
  return {
    pivot,
    radius: radius - 2,
    a0,
    a1,
    across: ACROSS,
    up,
    signs: sign(m.u - 15, "−") + sign(m.u + 33, "+"),
  };
}
const volt = meter("voltmeter", VOLT, "V", VOLTMETER, 20);
const amm = meter("ammeter", AMM, "A", AMMETER, 10);
// The meters' signs, on the case's ledge, drawn with the case.
for (const [part, g] of [
  ["voltmeter", volt],
  ["ammeter", amm],
]) {
  const item = R.items.find((i) => i.name === `${part}.case`);
  item.svg += g.signs;
}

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
  wire: "box-wood",
  cells: "black-plastic",
  key: "black-plastic",
  resistor: "black-plastic",
  ammeter: "black-plastic",
  voltmeter: "black-plastic",
  jockey: undefined,
  plug: undefined,
};

/** One decimal of a drawing unit is finer than a pixel at any zoom the lab offers. */
const tidy = (svg) => svg.replace(/(\d+\.\d)\d+/g, "$1");
/**
 * Each piece's way out on a part card's "taken apart" view, in the world: as the part really comes
 * apart. Terminal caps unscrew upwards off their studs, the cells lift out of their holder and its
 * end plates part, the key's blocks part and its plug lifts out, the former lifts off its pillars,
 * the dial comes forward off the meter's face, the wire lifts off its board. Pieces on a piece that
 * moves (a terminal on a block) move with it.
 */
function cardMove(name) {
  const L = 1; // toward the screen's left is +y
  const side =
    [
      [/^cells\.(end|terminal)-/, 10 * L],
      [/^cells\.(end|terminal)\+/, -10 * L],
      [/^key\.(block|terminal)-1/, 9 * L],
      [/^key\.(block|terminal)-2/, -9 * L],
      [/^resistor\.(pillar|terminal)-0/, 9 * L],
      [/^resistor\.(pillar|terminal)-1/, -9 * L],
      [/^wire\.(block|terminal)-P/, 14 * L],
      [/^wire\.(block|terminal)-Q/, -14 * L],
    ].find(([re]) => re.test(name))?.[1] ?? 0;
  const up = /\.terminal[^.]*\.(cap|post)$/.test(name)
    ? 12
    : /\.terminal[^.]*\.stud$/.test(name)
      ? 5
      : /^cells\.(cell|cap)-/.test(name)
        ? 26
        : /^plug\./.test(name)
          ? 24
          : name === "resistor.former"
            ? 18
            : name === "wire.constantan"
              ? 10
              : 0;
  const forward = /\.dial$/.test(name)
    ? 10
    : /\.zero$/.test(name)
      ? 16
      : name === "wire.rule"
        ? 8
        : 0;
  const lift = /\.dial$/.test(name) ? 4 : /\.zero$/.test(name) ? 6 : 0;
  return [forward, side, up + lift];
}

const items = R.items.map((item) => {
  const move = cardMove(item.name);
  return {
    part: item.part,
    ...(item.slot ? { slot: item.slot } : {}),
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
const V = A.cameraBasis(P).V;
const apartOut = Object.fromEntries(
  ORDER.map((piece) => [piece, { by: vec(MOVES[piece]), lift: round(G.dot3(MOVES[piece], V)) }]),
);
const dialOf = (g) => ({
  pivot: pt(g.pivot),
  radius: g.radius,
  from: round(g.a0),
  to: round(g.a1),
  across: vec(g.across),
  up: vec(g.up),
});
const letters = {
  cells: pt(W(CELLS.u0 + 10, CELLS.x1 + 12, 0)),
  key: pt(W(KEY.u1 + 12, KEY.x1, 0)),
  resistor: pt(W(RES.u1 + 12, RES.x1, 0)),
  voltmeter: pt(W(VOLT.u - METER.w / 2 + 6, VOLT.x0, METER.high + 12)),
  ammeter: pt(W(AMM.u + METER.w / 2 - 6, AMM.x0, METER.high + 12)),
  wire: pt(W(WIRE.u1 + 22, BOARD.x1 + 8, 0)),
  jockey: pt(add(JOCKEY.top, [0, -12, 6])),
};

const ts = `// Generated by packages/apparatus/figures/ohms-law/build.mjs from the Anatomy kit. Do not edit:
// change build.mjs and run it again (\`node build.mjs --audit\` must pass).

/** One drawn item, in painter's order. \`slot\` marks a part the app moves (the plug, the jockey). */
export interface OhmsLawArtItem {
  part: "bench" | "wire" | "jockey" | "cells" | "key" | "plug" | "resistor" | "ammeter" | "voltmeter";
  slot?: "jockey" | "plug";
  /** Its way out on a part card's taken-apart view, on screen. */
  card?: [number, number];
  /** Its painter's key at rest: larger is drawn later. Taken apart, it grows by its lift. */
  key: number;
  svg: string;
}

/** A meter's dial: the needle's pivot, its length, its sweep (radians, zero to full scale), and the face's axes on screen. */
export interface OhmsLawDial {
  pivot: [number, number];
  radius: number;
  from: number;
  to: number;
  across: [number, number];
  up: [number, number];
}

export const OHMS_LAW_ART = {
  width: ${WIDTH},
  height: ${HEIGHT},
  /** Each part's real material (packages/ui materials.css); its pieces may name their own. */
  materials: ${JSON.stringify(MATERIAL)} as Record<OhmsLawArtItem["part"], string | undefined>,
  /** Where each lead clips on, on top of its terminal. */
  terminals: ${JSON.stringify(Object.fromEntries(Object.entries(terminals).map(([n, p]) => [n, pt(p)])))} as Record<string, [number, number]>,
  /** Where the bench rests a lead's slack: screen units per world unit down. */
  down: ${JSON.stringify(vec([0, 0, -1]))},
  /** The jockey: its lead's terminal at PJ = 0.5 m, its knife edge, the way along the wire per metre, and its lift. */
  jockey: {
    top: ${JSON.stringify(pt(JOCKEY.top))},
    tip: ${JSON.stringify(pt(JOCKEY.tip))},
    rest: 0.5,
    perMetre: ${JSON.stringify(vec(mul(ACROSS, PER_M)))},
    lift: ${JSON.stringify(vec([0, 0, 7]))},
  },
  /** The plug: where its head is when pushed in, and how far it rises when pulled out. */
  plug: { head: ${JSON.stringify(pt(PLUG.at))}, out: ${JSON.stringify(vec([0, 0, 22]))} },
  dials: { ammeter: ${JSON.stringify(dialOf(amm))}, voltmeter: ${JSON.stringify(dialOf(volt))} } as Record<"ammeter" | "voltmeter", OhmsLawDial>,
  letters: ${JSON.stringify(letters)} as Record<string, [number, number]>,
  /** Each part's box in the drawing [x0, y0, x1, y1], for close-ups and part cards. */
  boxes: ${JSON.stringify(boxes)} as Record<string, [number, number, number, number]>,
  apart: {
    order: ${JSON.stringify(ORDER)},
    stagger: ${STAGGER},
    pieces: ${JSON.stringify(PIECE)} as Record<string, string>,
    out: ${JSON.stringify(apartOut)} as Record<string, { by: [number, number]; lift: number }>,
  },
  items: ${JSON.stringify(items)} as OhmsLawArtItem[],
} as const;
`;
writeFileSync(join(HERE, "..", "..", "src", "ohms-law-art.ts"), ts);

// A page to look at: the bench wired as the diagram says, needles at 0.42 A and 1.9 V.
const needle = (g, frac) => {
  const a = g.a0 + (g.a1 - g.a0) * frac;
  const end = add(
    g.pivot,
    add(mul(g.across, g.radius * Math.cos(a)), mul(g.up, g.radius * Math.sin(a))),
  );
  return `<path class="pa-needle" d="M${pt(g.pivot).join(" ")}L${pt(end).join(" ")}"/>`;
};
const leads = [
  ["cell+", "R.1"],
  ["R.2", "A+"],
  ["A-", "wire.Q"],
  ["wire.P", "key.1"],
  ["key.2", "cell-"],
  ["V+", "cell+"],
  ["V-", "cell-"],
]
  .map(([a, b]) => {
    const p = at(terminals[a]);
    const q = at(terminals[b]);
    const sag = 18 + 0.1 * Math.hypot(q[0] - p[0], q[1] - p[1]);
    return `<path class="pa-lead" data-plus="${a.includes("+") || b.includes("+")}" d="M${p.join(" ")}C${p[0]} ${p[1] + sag} ${q[0]} ${q[1] + sag} ${q.join(" ")}"/>`;
  })
  .join("");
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
const CSS =
  MATERIALS_CSS +
  `.pa-needle{stroke:#111;stroke-width:0.9;fill:none}.pa-lead{fill:none;stroke:#222;stroke-width:2.2;stroke-linecap:round}.pa-lead[data-plus=true]{stroke:#c62828}`;
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: "Ohm's law and the potentiometer on a laboratory bench.",
  body: [body, leads, needle(amm, 0.42), needle(volt, 0.38)],
});
const page = k.pageHtml({
  title: "Ohm's law",
  theme: THEME,
  body: `<style>${CSS}</style>${k.plateHtml({ fig: "Fig 1", title: "Ohm's law", hint: "", readout: "I = 0.42 A", body: `<div class="iso-stage">${svg}</div>` })}`,
  width: WIDTH + 60,
});
writeFileSync(join(HERE, THEME === "light" ? "ohms-law-light.html" : "ohms-law.html"), page);
console.log("wrote", `${(ts.length / 1024).toFixed(0)} KB art`, `${R.items.length} items`);

A.auditOrExit(R, P, {});
