// The electric field, drawn with the Anatomy kit (../../kit): a worktop with a sheet of squared paper on
// it, and what stands on the paper: charged metal spheres on insulating rods, two metal plates on
// insulating feet, and a small probe. A high-voltage supply stands at the side. Each is drawn once,
// about the origin: the projection is affine, so the live layer slides it to its place.
//
//   node build.mjs --module   writes ../../src/electric-field/art.ts
//   bun page.ts               electric-field-light.html: the live figure, for its card picture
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
const TOP = plan(-206, 312, -200, 200, 2);
const PAPER = plan(-190, 190, -186, 186, 1);
const PAPER_H = 0.8;
/** How high over the paper the middles of the spheres, the probe and the plates are. */
const LEVEL = 62;
const RADIUS = 20;
const PLATE = { half: 100, thick: 3, low: 14, high: 110 };
const SUPPLY = { u0: 214, u1: 300, x0: -150, x1: -70, h: 46 };

const FIT = [...k.boxCorners(TOP, -12, 0), W(-160, -160, 112), W(160, -160, 112)];
const CAMERA = { pad: 10, azimuth: 24, elevation: 40 };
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
          }) + (o.extra ?? ""),
        ),
      [A.slab(p, z, h, { name: part, ground: o.ground ?? false }, 3)],
    );
  const turned = (part, from, axis, profile, material, o = {}) => {
    const F = G.frameAlong(from, axis);
    put(
      part,
      G.pointOf(F, (profile[0][0] + profile.at(-1)[0]) / 2, 0, 0),
      (o.under ?? "") +
        M(
          material,
          S(G.solidOf(profile, F, P, { steps: o.steps ?? 22 }), { tone: o.tone ?? "mid" }),
        ),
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
  return compactSvg(sorted.map((i) => i.svg).join(""));
}

const bench = drawing("bench", ({ slab, turned }) => {
  const seams = [-100, 0, 100];
  slab("bench.top", TOP, -12, 12, "bench-wood", {
    tone: "lo",
    bevel: 1,
    ground: true,
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -12, 0, { along: "y", seed: 33 }) +
      B.wood(TOP, 0, { along: "y", seams, seed: 71, gap: 6.4 }) +
      Ln(seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      B.shade("supply", plan(SUPPLY.u0, SUPPLY.u1, SUPPLY.x0, SUPPLY.x1, 3), 0, SUPPLY.h, TOP),
  });
  // Squares of 2 cm, from edge to edge.
  const rules = [];
  for (let v = -180; v <= 180; v += 20) {
    rules.push(
      k.lineOnTop([v, -190], [v, 190], PAPER_H, P),
      k.lineOnTop([-186, v], [186, v], PAPER_H, P),
    );
  }
  slab("bench.paper", PAPER, 0, PAPER_H, "screen-white", {
    tone: "lo",
    bevel: 0,
    extra: Ln(rules.join(""), { tone: "faint" }),
  });
  const s = plan(SUPPLY.u0, SUPPLY.u1, SUPPLY.x0, SUPPLY.x1, 3);
  slab("supply.case", s, 0, SUPPLY.h, "black-plastic", {
    bevel: 1,
    inner: Ln(k.sideSeam(s, 10, P, 3) + k.sideSeam(s, 38, P, 3), { tone: "faint" }),
  });
  const win = plan(SUPPLY.u0 + 8, SUPPLY.u1 - 8, SUPPLY.x0 + 44, SUPPLY.x1 - 10, 0.8);
  slab("supply.window", win, SUPPLY.h, 0.6, "lcd", {
    tone: "hi",
    bevel: 0,
    extra: k
      .faceTextSvg(
        planeMatrix(W(SUPPLY.u1 - 12, SUPPLY.x1 - 17.5, SUPPLY.h + 0.6), [0, -1, 0], [1, 0, 0]),
        "0 V",
        { size: 16, tone: "hi", anchor: "end" },
      )
      .replace("<text", "<text data-supply"),
  });
  for (const [i, u] of [SUPPLY.u0 + 16, SUPPLY.u1 - 16].entries())
    turned(
      `supply.post${i}`,
      W(u, SUPPLY.x0 + 20, SUPPLY.h),
      UP,
      [
        [0, 5],
        [8, 5],
        [9, 4],
      ],
      i ? "black-plastic" : "red-plastic",
      { steps: 18, tone: "hi" },
    );
});

const SHADE_ON = plan(-400, 400, -400, 400, 1);
/** A rod on a round foot; the paper under it is the origin's z = 0. */
const stand = ({ turned }, foot, rod, top) => {
  turned(
    "foot",
    [0, 0, 0],
    UP,
    [
      [0, foot],
      [3, foot],
      [4.4, foot - 2],
    ],
    "black-plastic",
    { steps: 26, ground: true },
  );
  turned(
    "rod",
    [0, 0, 4.4],
    UP,
    [
      [0, rod],
      [top - 4.4, rod],
    ],
    "glass",
    { steps: 12 },
  );
};
const ball = (r) =>
  Array.from({ length: 13 }, (_, i) => {
    // From where it meets its rod to the top.
    const from = 0.12;
    const a = from + ((Math.PI - from) * i) / 12;
    return [r - r * Math.cos(a) - (r - r * Math.cos(from)), Math.max(0.05, r * Math.sin(a)), 1];
  });
/** What a stand throws on the paper, under everything that stands there. */
const cast = (foot, height) => compactSvg(B.shadeRound("stand", 0, 0, foot, 0, height, SHADE_ON));
const sphere = drawing("sphere", (d) => {
  const from = LEVEL - RADIUS * Math.cos(0.12);
  stand(d, 16, 2.2, from);
  d.turned("ball", [0, 0, from], UP, ball(RADIUS), "chrome", { steps: 44, tone: "hi" });
});
const probe = drawing("probe", (d) => {
  const from = LEVEL - 4 * Math.cos(0.12);
  stand(d, 9, 1, from);
  d.turned("tip", [0, 0, from], UP, ball(4), "brass", { steps: 18, tone: "hi" });
});
const plateCast = compactSvg(
  B.shade(
    "stand",
    plan(-PLATE.thick / 2, PLATE.thick / 2, -PLATE.half, PLATE.half, 0.4),
    0,
    80,
    SHADE_ON,
  ),
);
const plate = drawing("plate", ({ slab }) => {
  const { half, thick, low, high } = PLATE;
  for (const x of [-70, 70])
    slab(`foot${x}`, plan(-13, 13, x - 9, x + 9, 2), 0, low, "black-plastic", {
      ground: true,
      bevel: 0.8,
    });
  const p = plan(-thick / 2, thick / 2, -half, half, 0.4);
  slab("plate", p, low, high - low, "aluminium", { bevel: 0.4, tone: "hi" });
});

const round = (key, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);
if (process.argv.includes("--module")) {
  const art = {
    width: WIDTH,
    height: HEIGHT,
    P,
    paper: PAPER_H,
    level: LEVEL,
    radius: RADIUS,
    plate: PLATE,
    posts: [SUPPLY.u0 + 16, SUPPLY.u1 - 16].map((u) => [u, SUPPLY.x0 + 20, SUPPLY.h + 8]),
    bench,
    casts: { sphere: cast(16, 74), probe: cast(9, 40), plate: plateCast },
    sphere,
    probe,
    plates: plate,
  };
  const ts = `// Generated by packages/apparatus/figures/electric-field/build.mjs --module. Do not edit by hand.
// The bench, and each thing that stands on it, drawn about the origin: the live layer slides it to its
// place. The physics is not here: the app takes it from @pa/physics.
export const FIELD_ART = ${JSON.stringify(art, round)} as const;
`;
  writeFileSync(join(HERE, "../../src/electric-field/art.ts"), ts);
  console.log(`wrote art.ts ${(ts.length / 1024).toFixed(0)} KB, ${WIDTH} x ${HEIGHT}`);
}
