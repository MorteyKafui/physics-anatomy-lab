// Light from hydrogen, drawn with the Anatomy kit (../../kit): a holder for a tube of glowing gas, a
// collimator, a turntable with a scale of degrees and a grating on it, and a box that shows the angle.
// The telescope swings round the table, so the live layer draws it, with the glow and the light.
//
//   node build.mjs --module   writes ../../src/light-from-hydrogen/art.ts
//   bun page.ts               light-from-hydrogen-light.html: the live figure, for its card picture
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
const TOP = plan(-196, 196, -76, 134, 2);
/** The turntable: its middle, its radius and its top. The light goes along at `beam`. */
const TABLE = { u: 14, x: -18, r: 58, z: 66, beam: 96 };
const LAMP = { u: -152, low: 26, high: 168 };
const TUBE = { from: -122, to: -52, r: 11 };
const BOX = { u0: -184, u1: -70, x0: 62, x1: 106, h: 48 };

const FIT = [...k.boxCorners(TOP, -12, 0), W(LAMP.u, TABLE.x, LAMP.high + 12)];
const CAMERA = { pad: 10, azimuth: 24, elevation: 32 };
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
      M(
        material,
        S(G.solidOf(profile, F, P, { steps: o.steps ?? 22 }), { tone: o.tone ?? "mid" }) +
          (o.extra ?? ""),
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
  return compactSvg(
    sorted.map((i) => `<g class="lh-part" data-kind="${i.part}">${i.svg}</g>`).join(""),
  );
}

const box = (b, r = 3) => plan(b.u0, b.u1, b.x0, b.x1, r);
const X = TABLE.x;
const bench = drawing("bench", ({ slab, turned }) => {
  const seams = [-24, 28, 80];
  const lamp = plan(LAMP.u - 22, LAMP.u + 22, X - 20, X + 20, 3);
  const stand = plan(-101, -73, X - 16, X + 16, 2.5);
  const ticks = [];
  const on = (deg, r) => {
    const a = (deg * Math.PI) / 180;
    return [X + r * Math.sin(a), -(TABLE.u + r * Math.cos(a))];
  };
  for (let deg = -90; deg <= 90; deg += 5)
    ticks.push(
      k.lineOnTop(on(deg, deg % 30 === 0 ? 47 : deg % 10 === 0 ? 50 : 53), on(deg, 56), TABLE.z, P),
    );
  slab("bench.top", "bench", TOP, -12, 12, "bench-wood", {
    tone: "lo",
    bevel: 1,
    ground: true,
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -12, 0, { along: "y", seed: 61 }) +
      B.wood(TOP, 0, { along: "y", seams, seed: 97, gap: 4.8 }) +
      Ln(seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      B.shade("lamp", lamp, 0, 90, TOP) +
      B.shade("collimator", stand, 0, 80, TOP) +
      B.shadeRound("table", X, -TABLE.u, 50, 0, 60, TOP) +
      B.shade("reader", box(BOX), 0, BOX.h, TOP),
  });
  slab("lamp.base", "lamp", lamp, 0, LAMP.low, "black-plastic", {
    bevel: 1.2,
    inner: Ln(k.sideSeam(lamp, 7, P, 3), { tone: "faint" }),
  });
  slab(
    "lamp.back",
    "lamp",
    plan(LAMP.u - 7, LAMP.u + 7, X - 18, X - 13, 1),
    LAMP.low,
    LAMP.high + 8 - LAMP.low,
    "black-plastic",
    { bevel: 0.6 },
  );
  slab("collimator.foot", "collimator", stand, 0, 7, "cast-iron", { bevel: 1.1 });
  slab(
    "collimator.post",
    "collimator",
    plan(-92, -82, X - 7, X + 7, 1),
    7,
    TABLE.beam - TUBE.r - 7,
    "aluminium",
    { bevel: 0.5 },
  );
  turned(
    "collimator.tube",
    "collimator",
    W(TUBE.from, X, TABLE.beam),
    [0, -1, 0],
    [
      [0, TUBE.r + 2],
      [6, TUBE.r + 2],
      [6.4, TUBE.r],
      [TUBE.to - TUBE.from - 6, TUBE.r],
      [TUBE.to - TUBE.from - 5.6, TUBE.r + 1.6],
      [TUBE.to - TUBE.from, TUBE.r + 1.6],
    ],
    "black-plastic",
    { steps: 36 },
  );
  turned(
    "table.foot",
    "table",
    W(TABLE.u, X, 0),
    UP,
    [
      [0, 50],
      [6, 50],
      [9, 47],
    ],
    "cast-iron",
    { steps: 56, ground: true },
  );
  turned(
    "table.pillar",
    "table",
    W(TABLE.u, X, 9),
    UP,
    [
      [0, 17],
      [TABLE.z - 6 - 9, 17],
    ],
    "steel",
    { steps: 32 },
  );
  turned(
    "table.top",
    "table",
    W(TABLE.u, X, TABLE.z - 6),
    UP,
    [
      [0, TABLE.r - 1],
      [1, TABLE.r],
      [6, TABLE.r],
    ],
    "aluminium",
    { steps: 72, tone: "hi", extra: Ln(ticks.join(""), { tone: "lo" }) },
  );
  slab("reader.case", "reader", box(BOX), 0, BOX.h, "black-plastic", {
    bevel: 1.1,
    inner: Ln(k.sideSeam(box(BOX), 6, P, 3), { tone: "faint" }),
  });
});

const round = (key, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);
if (process.argv.includes("--module")) {
  const art = {
    width: WIDTH,
    height: HEIGHT,
    P,
    table: TABLE,
    lamp: LAMP,
    tube: TUBE,
    box: BOX,
    spots: {
      lamp: [LAMP.u, X, LAMP.high + 8],
      collimator: [-88, X, TABLE.beam + TUBE.r],
      table: [TABLE.u - 40, X + 34, TABLE.z],
      reader: [BOX.u1 - 14, BOX.x0 + 20, BOX.h],
    },
    bench,
  };
  const ts = `// Generated by packages/apparatus/figures/light-from-hydrogen/build.mjs --module. Do not edit by hand.
// The lamp's holder, the collimator, the turntable and the box that shows the angle. The physics is
// not here: the app takes it from @pa/physics.
export const HYDROGEN_ART = ${JSON.stringify(art, round)} as const;
`;
  writeFileSync(join(HERE, "../../src/light-from-hydrogen/art.ts"), ts);
  console.log(`wrote art.ts ${(ts.length / 1024).toFixed(0)} KB, ${WIDTH} x ${HEIGHT}`);
}
