// A metre rule on a knife edge, drawn with the Anatomy kit (../../kit): a worktop, and the iron stand
// whose two posts carry the knife edge, with pegs that stop the rule and a scale for its pointer.
//
//   node build.mjs --module   writes ../../src/metre-rule/art.ts
//   bun page.ts               metre-rule-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed"
//
// The figure does no physics. The rule and its loads are drawn by the app (src/metre-rule/live.tsx),
// because they tilt and slide; the stand is drawn at the middle and slides along the bench there.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as A from "../../kit/audit.mjs";
import { benchWith } from "../bench.mjs";
import { compactSvg } from "../compact-svg.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

// ---------- world: 1 unit = 2.5 mm, z up ----------
// x runs toward the viewer; plans are written in (u, x) with u = -y, to the screen's right.
const W = (u, x, z) => [x, -u, z];
const plan = (u0, u1, x0, x1, r = 1) => ({ x: x0, y: -u1, w: x1 - x0, d: u1 - u0, r });

const TOP = plan(-226, 226, -36, 40, 2);
const TOP_H = 12;
/** The knife edge's height; the rule is 4 units to the centimetre, and hangs `under` it. */
const KNIFE = 110;
const RULE = { per: 4, deep: 10, thick: 2.4, under: 8 };
/** The furthest the pegs let it tilt, degrees. */
const STOP = 10;

const FIT = [...k.boxCorners(TOP, -TOP_H, 0), ...k.boxCorners(TOP, 0, 186)];
// Square on, so that a level rule is drawn level.
const CAMERA = { pad: 10, azimuth: 0, elevation: 18 };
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

// ---------- the worktop ----------
{
  const seams = [-10, 16];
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
        B.side(TOP, -TOP_H, 0, { along: "y", seed: 8 }) +
        B.wood(TOP, 0, { along: "y", seams, seed: 41, gap: 4.6 }) +
        Ln(planks, { tone: "faint" }),
    },
  );
}

// ---------- the stand ----------
const BASE = plan(-28, 28, -20, 24, 3);
const iron = { material: "cast-iron" };
slab(
  "stand",
  "stand.base",
  BASE,
  0,
  6,
  { tone: "mid" },
  { ...iron, bevel: 1.2, under: B.shade("stand", BASE, 0, 16, TOP) },
);
/** Its two posts, behind the rule and in front of it, each with a hard steel seat for the knife. */
const posts = { back: [-14, -9], front: [9, 14] };
for (const [side, [x0, x1]] of Object.entries(posts)) {
  const part = side === "front" ? "front" : "stand";
  slab(part, `${side}.shoe`, plan(-9, 9, x0 - 2, x1 + 2, 1.5), 6, 4, { tone: "mid" }, iron);
  slab(part, `${side}.post`, plan(-3.6, 3.6, x0, x1, 0.8), 10, KNIFE - 13, { tone: "mid" }, iron);
  slab(
    part,
    `${side}.seat`,
    plan(-5, 5, x0 - 0.6, x1 + 0.6, 0.8),
    KNIFE - 3,
    3,
    { tone: "hi" },
    { bevel: 0.4, material: "steel" },
  );
}
/** The bar behind the rule, and the two pegs that stick out under it. */
{
  const rad = (STOP * Math.PI) / 180;
  const out = 22;
  // Where the rule's under edge is at a peg, at the furthest tilt.
  const low = RULE.under + RULE.deep / 2;
  const peg = KNIFE - low / Math.cos(rad) - out * Math.tan(rad) - 3;
  slab(
    "stand",
    "stand.bar",
    plan(-26, 26, -9, -6, 0.6),
    peg - 2,
    7,
    { tone: "mid" },
    { ...iron, bevel: 0.4 },
  );
  for (const [name, u] of [
    ["left", -out],
    ["right", out],
  ])
    slab(
      "stand",
      `stand.peg-${name}`,
      plan(u - 1.5, u + 1.5, -6, 4, 0.5),
      peg,
      3,
      { tone: "hi" },
      { bevel: 0.4, material: "brass" },
    );
}
/** The pointer's scale, on the front post: a mark for each 2 degrees, the middle one longest. */
const POINTER = { long: 56, x: 16.5 };
{
  const plate = plan(-13, 13, 14, 15.4, 0.6);
  const [z0, z1] = [KNIFE - POINTER.long - 9, KNIFE - POINTER.long + 6];
  let ticks = "";
  for (let deg = -STOP; deg <= STOP; deg += 2) {
    const a = (deg * Math.PI) / 180;
    const on = (r) => at(W(-Math.sin(a) * r, 15.5, KNIFE - Math.cos(a) * r));
    ticks += k.pathOf([on(POINTER.long + 1), on(POINTER.long + (deg === 0 ? 7 : 4))]);
  }
  slab(
    "front",
    "front.scale",
    plate,
    z0,
    z1 - z0,
    { tone: "hi" },
    { bevel: 0.3, material: "screen-white", extra: `<path class="ru-ticks" d="${ticks}"/>` },
  );
}

// ---------- two props that hold the rule level ----------
// One under each end, clear of where loads are mostly hung. Level, the rule always lies over the same
// place on the bench, wherever its knife edge is, so they need not move. The app shows them.
{
  const foot = KNIFE - RULE.under - RULE.deep / 2;
  for (const [name, u] of [
    ["left", -190],
    ["right", 190],
  ]) {
    const base = plan(u - 11, u + 11, -11, 11, 2);
    slab(
      "props",
      `prop.base-${name}`,
      base,
      0,
      4,
      { tone: "mid" },
      { ...iron, bevel: 0.8, under: B.shade("props", base, 0, 8, TOP) },
    );
    slab(
      "props",
      `prop.post-${name}`,
      plan(u - 2.4, u + 2.4, -2.4, 2.4, 0.8),
      4,
      foot - 7,
      { tone: "mid" },
      { bevel: 0.4, material: "steel" },
    );
    slab(
      "props",
      `prop.pad-${name}`,
      plan(u - 7, u + 7, -4, 4, 1),
      foot - 3,
      3,
      { tone: "hi" },
      { bevel: 0.5, material: "black-plastic" },
    );
  }
}

// ---------- settle, then write ----------
A.settle(R, P);
const ordered = [...R.items].sort((a, b) => a.key - b.key);
const some = (part) =>
  ordered
    .filter((i) => i.part === part)
    .map((i) => `<g class="it">${i.svg}</g>`)
    .join("");
// The rule goes between the posts, so the stand is in two halves with the rule drawn in the gap.
const rig =
  `<g class="ru-part" data-piece="bench" data-material="bench-wood">${some("bench")}</g>` +
  `<g class="ru-part" data-piece="stand" data-slides="">${some("stand")}</g>` +
  `<g class="ru-part" data-piece="props">${some("props")}</g>` +
  `<g class="ru-part" data-piece="rule" data-draw="rule"></g>` +
  `<g class="ru-part" data-piece="stand" data-draw="knife"></g>` +
  `<g class="ru-part" data-piece="stand" data-slides="">${some("front")}</g>` +
  `<g class="ru-part" data-piece="stand" data-draw="pointer"></g>` +
  `<g class="ru-part" data-piece="orange" data-draw="orange"></g>` +
  `<g class="ru-part" data-piece="blue" data-draw="blue"></g>` +
  `<g class="ru-part" data-piece="green" data-draw="green"></g>`;
const LABEL =
  "A boxwood metre rule balanced on a knife edge, held up by an iron stand on a wooden worktop. Up to three loads, orange, blue and green, hang from it on threads.";
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: LABEL,
  body: `<g class="ru-rig">${rig}</g>`,
  className: "ru-svg",
});
const round6 = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
const layout = {
  P,
  width: WIDTH,
  height: HEIGHT,
  knife: KNIFE,
  rule: RULE,
  stop: STOP,
  pointer: POINTER,
};
if (process.argv.includes("--module")) {
  const ts = `// Generated by packages/apparatus/figures/metre-rule/build.mjs --module. Do not edit by hand.
// The bench's static drawing (the kit's audited items) and the layout the live layer needs. The
// physics is not here: the app takes it from @pa/physics. Points are [u, x, z]: to the right, toward
// the viewer, and up, in units of 2.5 mm.
export const RULE_SVG = ${JSON.stringify(compactSvg(svg))};

export const RULE_LAYOUT = ${JSON.stringify(layout, (key, v) => round6(v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "metre-rule", "art.ts"), ts);
  console.log("wrote art.ts", `${(ts.length / 1024).toFixed(0)} KB`, `${R.items.length} items`);
}
A.auditOrExit(R, P, {});
