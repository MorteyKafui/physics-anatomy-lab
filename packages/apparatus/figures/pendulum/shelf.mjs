// Things on the apparatus shelf that the simple pendulum does not need, drawn with the Anatomy kit
// in the bench's camera: a mercury-in-glass thermometer, a glass beaker and a spiral spring on a
// hook. Each is a small figure of its own.
//
//   node shelf.mjs            writes ../../src/shelf-art.ts and shelf.html (to look at)
//   node shelf.mjs --audit    must end "audit passed" for every figure
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as A from "../../kit/audit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CAMERA = { pad: 12, azimuth: 52, elevation: 26 };
const W = 200;
const H = 200;
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const round = (v) => Math.round(v * 100) / 100;

/** One figure: a list of drawing steps given the projection and a recorder, fitted to its points. */
function figure(fit, draw) {
  const P = k.fitProjection(fit, W, H, CAMERA);
  const R = A.recorder(P);
  const put = (name, at, svg, shapes) =>
    R.put({ name, at, svg, shapes: shapes.map(R.solid), piece: "rig" });
  draw(P, put);
  A.settle(R, P);
  R.items.sort((a, b) => a.key - b.key);
  if (process.argv.includes("--audit")) A.auditOrExit(R, P, {});
  return R.items.map((i) => i.svg).join("");
}

// A thermometer lying on a felt pad: glass stem with its scale, the bulb, the thread of mercury.
const thermometer = figure(
  [
    [-80, -14, -4],
    [80, 14, -4],
    [-80, 0, 10],
    [80, 0, 10],
  ],
  (P, put) => {
    const pad = { x: -80, y: -14, w: 160, d: 28, r: 3 };
    put("stand.pad", [0, 0, -2], S(k.slabOf(pad, -4, 4, P, 4, 0.6), { tone: "lo" }), [
      A.slab(pad, -4, 4, { name: "stand.pad", ground: true }, 4),
    ]);
    const F = G.frameAlong([-70, 0, 4], [1, 0, 0]);
    const stem = [
      [0, 3.6, 1],
      [6, 4],
      [140, 4],
      [143, 3.2, 1],
      [144, 0, 1],
    ];
    const scale = [];
    for (let s = 20; s <= 130; s += 5) scale.push(G.arcOf(F, s, 4, P, { from: 0.9, to: 2.2 }));
    put(
      "glass.stem",
      G.pointOf(F, 70, 0, 0),
      S(G.solidOf(stem, F, P), { tone: "hi" }) + Ln(scale.join(""), { tone: "lo" }),
      [A.solid(F, stem, { name: "glass.stem" })],
    );
    const bulb = [
      [-12, 0, 1],
      [-10, 3.4, 1],
      [-4, 4.2, 1],
      [0, 3.6, 1],
    ];
    put(
      "glass.bulb",
      G.pointOf(F, -6, 0, 0),
      S(G.solidOf(bulb, F, P), { tone: "hi", className: "pa-mercury" }),
      [A.solid(F, bulb, { name: "glass.bulb" })],
    );
  },
);

// A 250 ml glass beaker with its spout and the graduations printed on its side.
const beaker = figure(
  [
    [-34, -34, 0],
    [34, 34, 0],
    [0, 0, 80],
  ],
  (P, put) => {
    const F = G.frameAlong([0, 0, 0], [0, 0, 1]);
    const body = [
      [0, 0],
      [0, 28],
      [76, 28],
      [78, 29.5, 1],
    ];
    const marks = [20, 35, 50, 65].map((s) => G.arcOf(F, s, 28, P, { from: 0.2, to: 1.1 }));
    put(
      "glass.beaker",
      [0, 0, 38],
      S(G.lathe(body, F, P, { fill: "hull", hole: [78, 27] }), { tone: "hi" }) +
        Ln(marks.join(""), { tone: "lo" }) +
        Ln(G.circleOf(F, 78, 29.5, P), { tone: "mid" }),
      [A.solid(F, [...body, [78, 0]], { name: "stand.beaker", ground: true })],
    );
  },
);

// A spiral spring hanging from a hook, with its pointer and a hanger at the foot.
const spring = figure(
  [
    [-20, -20, 0],
    [20, 20, 0],
    [0, 0, 150],
  ],
  (P, put) => {
    const base = { x: -20, y: -20, w: 40, d: 40, r: 3 };
    put("stand.base", [0, 0, 2], S(k.slabOf(base, 0, 4, P, 4, 0.6), { tone: "lo" }), [
      A.slab(base, 0, 4, { name: "stand.base", ground: true }, 4),
    ]);
    const post = G.frameAlong([-14, 0, 4], [0, 0, 1]);
    put("stand.post", [-14, 0, 75], S(G.disc(0, 142, 2.4, post, P), { tone: "mid" }), [
      A.disc(post, 0, 142, 2.4, { name: "stand.post" }),
    ]);
    const arm = G.frameAlong([-11.6, 0, 140], [1, 0, 0]);
    put("stand.arm", [0, 0, 140], S(G.disc(0, 12, 1.6, arm, P), { tone: "mid" }), [
      A.disc(arm, 0, 12, 1.6, { name: "stand.arm" }),
    ]);
    // The coil: a helix of 14 turns, its near half drawn over the far half.
    const V = G.viewOf(P);
    const front = [];
    const back = [];
    const turns = 14;
    const steps = turns * 24;
    let run = [];
    let near = null;
    for (let i = 0; i <= steps; i++) {
      const a = (i / 24) * 2 * Math.PI;
      const p = [5 * Math.cos(a), 5 * Math.sin(a), 138.4 - (68.4 * i) / steps];
      const isNear = Math.cos(a) * V[0] + Math.sin(a) * V[1] >= 0;
      if (near !== null && isNear !== near) {
        run.push(p);
        (near ? front : back).push(k.pathOf(run.map((q) => k.iso(q, P))));
        run = [];
      }
      near = isNear;
      run.push(p);
    }
    (near ? front : back).push(k.pathOf(run.map((q) => k.iso(q, P))));
    put(
      "spring",
      [0, 0, 103],
      Ln(back.join(""), { tone: "lo" }) + Ln(front.join(""), { tone: "hi" }),
      [A.cylinder(0, 0, 5, 70, 68.4, { name: "spring" })],
    );
    const hanger = G.frameAlong([0, 0, 52], [0, 0, 1]);
    put("hanger", [0, 0, 60], S(G.disc(0, 18, 7, hanger, P), { tone: "hi" }), [
      A.disc(hanger, 0, 18, 7, { name: "hanger" }),
    ]);
  },
);

const items = { thermometer, beaker, spring };
const ts = `// Generated by packages/apparatus/figures/pendulum/shelf.mjs from the Anatomy kit. Do not edit.

/** The distractors on the pendulum's apparatus shelf, each a ${W} × ${H} figure. */
export const SHELF_ART = {
  width: ${W},
  height: ${H},
  items: ${JSON.stringify(items)},
} as const;

export type ShelfDistractor = keyof typeof SHELF_ART.items;
`;
writeFileSync(join(HERE, "..", "..", "src", "shelf-art.ts"), ts);
const page = k.pageHtml({
  title: "Shelf",
  body: `<div style="display:flex;gap:16px">${Object.values(items)
    .map(
      (b) =>
        `<div style="width:200px">${k.figureSvg({ width: W, height: H, label: "", body: b })}</div>`,
    )
    .join("")}</div>`,
  width: 700,
});
writeFileSync(join(HERE, "shelf.html"), page);
console.log("wrote shelf-art.ts", `${(ts.length / 1024).toFixed(0)} KB`, round(W));
