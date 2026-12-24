// Lamps in series and parallel, drawn with the Anatomy kit (../../kit): a wooden worktop with a
// battery holder for four dry cells, three small lamps in screw holders, an ammeter in the main wire
// a voltmeter, and a switch in the wire from the battery's plus.
//
//   node build.mjs --module   writes ../../src/lamps/art.ts
//   bun page.ts               lamps-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed"; with --open too, for the switch's other place
//
// The figure does no physics. Which cells and lamps are there, the wires between them, how bright
// each filament is and the meters' numbers are drawn by the app (src/lamps/live.tsx).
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

const TOP = plan(-150, 150, -86, 112, 2);
const TOP_H = 12;
// The battery: four cells end to end, each 50.5 mm long and 14 mm across, their + to the left, toward the first lamp.
const CELL = { u: -104, x: -58, long: 50.5, r: 7, gap: 1.5, z: 10.4 };
const CELLS = 4;
const endOf = (i) => CELL.u + i * (CELL.long + CELL.gap);
const TRAY = plan(-111, endOf(CELLS) + 5.5, CELL.x - 11, CELL.x + 11, 1.5);
// The lamps in a row in front of it, each holder with a terminal at either end.
const LAMP = { u: [-86, -24, 38], x: 16, half: 22, deep: 11, base: 5, socket: 13, r: 7.6 };
const TERMINAL = 17; // from the lamp's middle
const AMM = { u0: 88, u1: 144, x0: 14, x1: 62, h: 15 };
// The switch, in the wire that runs down the bench's left side: a lever between brass cheeks.
const SW = { u: -131, x0: -46, x1: 6, half: 8, base: 5, hinge: -31, jaw: -13, z: 11.6, long: 26 };
const VOLT = { u0: -114, u1: -58, x0: 66, x1: 104, h: 15 };

const FIT = [...k.boxCorners(TOP, -TOP_H, 0), W(LAMP.u[0], LAMP.x, 70), W(LAMP.u[2], LAMP.x, 70)];
const CAMERA = { pad: 12, azimuth: 30, elevation: 34 };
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
/** A brass terminal: a post with a knurled cap that clamps the wire, standing at height z. */
function terminal(part, name, u, x, z, cap = "brass", rest = {}) {
  const [cx, cy] = W(u, x, 0);
  cyl(
    part,
    `${name}.post`,
    cx,
    cy,
    1.5,
    z,
    3,
    { tone: "mid" },
    { steps: 12, material: "brass", ...rest },
  );
  cyl(
    part,
    `${name}.cap`,
    cx,
    cy,
    3,
    z + 3,
    4,
    { tone: "hi" },
    {
      steps: 18,
      material: cap,
      extra: Ln(k.knurl(cx, cy, 3, z + 3, z + 7, 16, P), { tone: "lo" }),
      ...rest,
    },
  );
}

// ---------- the worktop ----------
{
  const seams = [-40, 12, 62];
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
        B.side(TOP, -TOP_H, 0, { along: "y", seed: 21 }) +
        B.wood(TOP, 0, { along: "y", seams, seed: 53, gap: 4.6 }) +
        Ln(planks, { tone: "faint" }) +
        B.shade("battery", TRAY, 0, 8, TOP),
    },
  );
}

// ---------- the battery ----------
{
  const part = "battery";
  slab(
    part,
    "battery.tray",
    TRAY,
    0,
    3.4,
    { tone: "mid" },
    { bevel: 0.5, material: "black-plastic" },
  );
  // End plates with the springs' brass strips, and a terminal on each end of the tray.
  for (const [i, u] of [TRAY_U0(), TRAY_U1() - 3].entries())
    slab(
      part,
      `battery.end-${i}`,
      plan(u, u + 3, CELL.x - 9, CELL.x + 9, 0.6),
      3.4,
      14,
      { tone: "mid" },
      {
        bevel: 0.4,
        material: "black-plastic",
      },
    );
  for (let i = 0; i < CELLS; i++) {
    const u = endOf(i);
    const slot = { slot: `cell-${i}` };
    // From the left: the steel cap that is its +, a plain brass band, then the printed jacket.
    const [cap, band] = [1.6, 11];
    turned(
      part,
      `battery.cap-${i}`,
      W(u, CELL.x, CELL.z),
      ALONG,
      [
        [0, 2.6],
        [cap, 2.6],
      ],
      "steel",
      { steps: 16, tone: "hi", ...slot },
    );
    turned(
      part,
      `battery.band-${i}`,
      W(u + cap, CELL.x, CELL.z),
      ALONG,
      [
        [0, 5.6],
        [0.6, CELL.r],
        [band, CELL.r],
      ],
      "brass",
      { steps: 26, tone: "hi", ...slot },
    );
    turned(
      part,
      `battery.cell-${i}`,
      W(u + cap + band, CELL.x, CELL.z),
      ALONG,
      [
        [0, CELL.r],
        [CELL.long - cap - band - 0.6, CELL.r],
        [CELL.long - cap - band, 5.4],
      ],
      "cell-jacket",
      { steps: 26, tone: "hi", ...slot },
    );
  }
}

// ---------- the lamps ----------
for (const [i, u] of LAMP.u.entries()) {
  const part = "lamps";
  const slot = { slot: `holder-${i}` };
  const base = plan(u - LAMP.half, u + LAMP.half, LAMP.x - LAMP.deep, LAMP.x + LAMP.deep, 3);
  slab(
    part,
    `lamps.base-${i}`,
    base,
    0,
    LAMP.base,
    { tone: "mid" },
    {
      bevel: 0.7,
      material: "black-plastic",
      under: B.shade("lamps", base, 0, LAMP.base, TOP),
      extra: Dots(
        [-1, 1].map((s) => at(W(u + s * 9.5, LAMP.x + 7.5, LAMP.base))),
        { size: 0.6, tone: "lo" },
      ),
      ...slot,
    },
  );
  const up = [0, 0, 1];
  const foot = W(u, LAMP.x, LAMP.base);
  // The threaded socket.
  turned(
    part,
    `lamps.socket-${i}`,
    foot,
    up,
    [
      [0, 8.4],
      [2, 8.4],
      [2, 7],
      [LAMP.socket - LAMP.base, 7],
    ],
    "brass",
    { steps: 24, ...slot },
  );
  terminal(part, `lamps.left-${i}`, u - TERMINAL, LAMP.x, LAMP.base, "brass", slot);
  terminal(part, `lamps.right-${i}`, u + TERMINAL, LAMP.x, LAMP.base, "brass", slot);
  // The lamp itself: a brass screw cap and a clear glass bulb. It lifts out as one piece.
  const out = { slot: `bulb-${i}` };
  turned(
    part,
    `lamps.screw-${i}`,
    W(u, LAMP.x, LAMP.socket),
    up,
    [
      [0, 5],
      [0.8, 5.4],
      [5, 5.4],
      [5, 4.6],
    ],
    "brass",
    { steps: 20, tone: "hi", ...out },
  );
  const g = LAMP.r;
  turned(
    part,
    `lamps.glass-${i}`,
    W(u, LAMP.x, LAMP.socket + 5),
    up,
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
    { steps: 30, tone: "hi", ...out },
  );
}

// ---------- the switch ----------
/** The lever: a brass rod with a black handle, from its hinge along the bench, or lifted off. */
const OPEN = process.argv.includes("--open");
const LEVER = {
  rod: [
    [0, 1.3],
    [SW.jaw - SW.hinge + 3, 1.3],
  ],
  handle: [
    [SW.jaw - SW.hinge + 3, 1.6],
    [SW.jaw - SW.hinge + 4, 2.4],
    [SW.long + 2, 2.4],
    [SW.long + 3, 1.6],
  ],
};
function lever(open) {
  const a = open ? (55 * Math.PI) / 180 : 0;
  const F = G.frameAlong(W(SW.u, SW.hinge, SW.z), [Math.cos(a), 0, Math.sin(a)]);
  const svg =
    M("brass", S(G.solidOf(LEVER.rod, F, P, { steps: 14 }), { tone: "hi" })) +
    M("black-plastic", S(G.solidOf(LEVER.handle, F, P, { steps: 16 }), { tone: "mid" }));
  return { F, svg };
}
{
  const part = "switch";
  const base = plan(SW.u - SW.half, SW.u + SW.half, SW.x0, SW.x1, 2);
  slab(
    part,
    "switch.base",
    base,
    0,
    SW.base,
    { tone: "mid" },
    { bevel: 0.7, material: "black-plastic", under: B.shade(part, base, 0, SW.base, TOP) },
  );
  terminal(part, "switch.in", SW.u, SW.x0 + 5, SW.base, "brass");
  terminal(part, "switch.out", SW.u, SW.x1 - 5, SW.base, "brass");
  // Two cheeks at the hinge and two at the jaw, with the lever's thickness between them.
  for (const [name, x] of [
    ["hinge", SW.hinge],
    ["jaw", SW.jaw],
  ])
    for (const s of [-1, 1])
      slab(
        part,
        `switch.${name}-${s}`,
        plan(SW.u + s * 1.95 - 0.6, SW.u + s * 1.95 + 0.6, x - 2.2, x + 2.2, 0.2),
        SW.base,
        9,
        { tone: "hi" },
        { bevel: 0.2, steps: 2, material: "brass" },
      );
  const { F, svg } = lever(OPEN);
  put(
    part,
    "switch.lever",
    G.pointOf(F, SW.long / 2, 0, 0),
    svg,
    [
      A.solid(F, LEVER.rod, { name: "switch.rod" }),
      A.solid(F, LEVER.handle, { name: "switch.handle" }),
    ],
    { slot: "lever" },
  );
}

// ---------- the meters ----------
/** A digital meter: a black case, its window, a knob, and two terminals on a strip behind it. */
function meter(part, m, first) {
  const p = plan(m.u0, m.u1, m.x0, m.x1, 2);
  slab(
    part,
    `${part}.case`,
    p,
    0,
    m.h,
    { tone: "mid" },
    {
      bevel: 0.8,
      material: "black-plastic",
      under: B.shade(part, p, 0, m.h, TOP),
      inner: Ln(k.sideSeam(p, 5, P, 3), { tone: "faint" }),
    },
  );
  const win = plan(m.u0 + 5, m.u1 - 5, m.x1 - 25, m.x1 - 6, 0.6);
  slab(
    part,
    `${part}.window`,
    win,
    m.h,
    0.4,
    { tone: "hi", crease: "none" },
    {
      bevel: 0,
      steps: 2,
      material: "lcd",
      extra: k
        .faceTextSvg(planeMatrix(W(m.u1 - 8, m.x1 - 10, m.h + 0.4), [0, -1, 0], [1, 0, 0]), first, {
          size: 11,
          tone: "hi",
          anchor: "end",
        })
        .replace("<text", `<text data-digits="${part}"`),
    },
  );
  for (const [i, u] of postsOf(m).entries())
    terminal(
      part,
      `${part}.post-${i}`,
      u,
      m.x0 + 6,
      m.h,
      i === 0 ? "red-plastic" : "black-plastic",
    );
}
function postsOf(m) {
  return [m.u0 + 11, m.u1 - 11];
}
function TRAY_U0() {
  return -TRAY.y - TRAY.d;
}
function TRAY_U1() {
  return -TRAY.y;
}
meter("ammeter", AMM, "0.0 mA");
meter("voltmeter", VOLT, "0.00 V");

// ---------- settle, then write ----------
A.settle(R, P);
const ordered = [...R.items].sort((a, b) => a.key - b.key);
const MATERIAL = { bench: "bench-wood" };
const one = (i) =>
  `<g class="it lp-part" data-piece="${i.part}"${i.slot ? ` data-slot="${i.slot}"` : ""}${MATERIAL[i.part] ? ` data-material="${MATERIAL[i.part]}"` : ""}>${i.svg}</g>`;
const still = ordered.filter((i) => i.part !== "bench" && i.part !== "voltmeter");
const last = still.findLastIndex((i) => i.part === "battery");
const rig =
  ordered
    .filter((i) => i.part === "bench")
    .map(one)
    .join("") +
  `<g data-wires></g>` +
  still
    .slice(0, last + 1)
    .map(one)
    .join("") +
  `<g data-jumper></g>` +
  still
    .slice(last + 1)
    .map(one)
    .join("") +
  `<g data-hooks></g><g data-holes></g>` +
  `<g data-glow></g>` +
  `<g data-volts><g data-leads></g>` +
  ordered
    .filter((i) => i.part === "voltmeter")
    .map(one)
    .join("") +
  `</g>`;
const LABEL =
  "A battery and lamps on a wooden worktop. Four blue dry cells lie end to end in a black holder. In front of them stand three small glass lamps in screw holders with brass terminals, a lever switch, a digital ammeter and a digital voltmeter.";
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: LABEL,
  body: `<g class="lp-rig">${rig}</g>`,
  className: "lp-svg",
});
const round6 = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
const layout = {
  P,
  width: WIDTH,
  height: HEIGHT,
  lamps: LAMP.u,
  lampX: LAMP.x,
  terminal: TERMINAL,
  terminalZ: LAMP.base + 2,
  /** Where each cell ends, along the battery. */
  cellEnds: Array.from({ length: CELLS }, (_, i) => endOf(i) + CELL.long),
  cellZ: CELL.z,
  /** The middle of the glass, where the filament is, and how far a lamp lifts out. */
  filament: LAMP.socket + 5 + 8,
  glass: LAMP.r,
  socket: LAMP.socket,
  lift: 24,
  battery: { plus: [TRAY_U0(), CELL.x, 7], minus: [TRAY_U1(), CELL.x, 7] },
  ammeter: postsOf(AMM).map((u) => [u, AMM.x0 + 6, AMM.h + 2]),
  /** Where a wire meets the switch on each side, the way along it, and its lever's far end. */
  switch: {
    in: [SW.u, SW.x0 + 5, SW.base + 2],
    out: [SW.u, SW.x1 - 5, SW.base + 2],
    from: SW.x0,
    to: SW.x1,
  },
  ammeterBack: AMM.x0,
  ammeterTop: AMM.h,
  voltmeter: postsOf(VOLT).map((u) => [u, VOLT.x0 + 6, VOLT.h + 2]),
  anchors: {
    battery: [endOf(1), CELL.x, CELL.z + CELL.r],
    lamps: [LAMP.u[0], LAMP.x, LAMP.socket + 21],
    switch: [SW.u, SW.hinge, SW.z + 4],
    ammeter: [AMM.u1 - 6, AMM.x1 - 20, AMM.h],
    voltmeter: [VOLT.u0 + 6, VOLT.x1 - 10, VOLT.h],
  },
};
if (process.argv.includes("--module") && !OPEN) {
  const ts = `// Generated by packages/apparatus/figures/lamps/build.mjs --module. Do not edit by hand.
// The bench's static drawing (the kit's audited items) and the layout the live layer needs. The
// physics is not here: the app takes it from @pa/physics. Points are [u, x, z]: to the right, toward
// the viewer, and up, in mm.
export const LAMPS_SVG = ${JSON.stringify(compactSvg(svg))};

/** The switch's lever lifted, for its slot: the drawing above has it closed. */
export const OPEN_LEVER = ${JSON.stringify(compactSvg(lever(true).svg))};

export const LAMPS_LAYOUT = ${JSON.stringify(layout, (key, v) => round6(v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "lamps", "art.ts"), ts);
  console.log("wrote art.ts", `${(ts.length / 1024).toFixed(0)} KB`, `${R.items.length} items`);
}
A.auditOrExit(R, P, {});
