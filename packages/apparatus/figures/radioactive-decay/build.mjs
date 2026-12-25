// Radioactive decay, drawn with the Anatomy kit (../../kit): a rail with a scale, a sealed source in a
// block of lead at its right-hand end, and a counter. The Geiger tube slides on the rail, so the live
// layer draws it, with its lead, what the counter shows and what flies off the source.
//
//   node build.mjs --module   writes ../../src/radioactive-decay/art.ts
//   bun page.ts               radioactive-decay-light.html: the live figure, for its card picture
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
const TOP = plan(-190, 190, -82, 104, 2);
const RAIL = { u0: -152, u1: 156, half: 17, h: 12 };
/** The face of the source, and its height over the bench. */
const SOURCE = { u: 112, z: 52 };
const COUNTER = { u0: -178, u1: -62, x0: 44, x1: 92, h: 66 };

const FIT = [...k.boxCorners(TOP, -12, 0), W(-120, 0, 96), W(140, -10, 96)];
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
    sorted.map((i) => `<g class="rd-part" data-kind="${i.part}">${i.svg}</g>`).join(""),
  );
}

const box = (b, r = 3) => plan(b.u0, b.u1, b.x0, b.x1, r);
const bench = drawing("bench", ({ slab, turned }) => {
  const seams = [-34, 26, 74];
  const rail = plan(RAIL.u0, RAIL.u1, -RAIL.half, RAIL.half, 1.5);
  const block = plan(SOURCE.u + 3, SOURCE.u + 27, -24, 24, 2);
  const ticks = [];
  for (let mm = 0; mm <= 110; mm += 2) {
    const long = mm % 10 === 0 ? 10 : 5;
    const y = -(SOURCE.u - mm);
    ticks.push(k.lineOnTop([RAIL.half - long, y], [RAIL.half, y], RAIL.h, P));
  }
  slab("bench.top", "bench", TOP, -12, 12, "bench-wood", {
    tone: "lo",
    bevel: 1,
    ground: true,
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -12, 0, { along: "y", seed: 61 }) +
      B.wood(TOP, 0, { along: "y", seams, seed: 71, gap: 4.8 }) +
      Ln(seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      B.shade("rail", rail, 0, RAIL.h, TOP) +
      B.shade("source", block, 0, 78, TOP) +
      B.shade("counter", box(COUNTER), 0, COUNTER.h, TOP),
  });
  slab("rail", "rail", rail, 0, RAIL.h, "rule", {
    bevel: 0.6,
    extra: Ln(ticks.join(""), { tone: "lo" }),
  });
  slab("source.block", "source", block, RAIL.h, 78 - RAIL.h, "cast-iron", {
    bevel: 1.2,
    inner: Ln(k.sideSeam(block, 60, P, 3), { tone: "faint" }),
  });
  turned(
    "source.disc",
    "source",
    W(SOURCE.u, 0, SOURCE.z),
    [0, -1, 0],
    [
      [0, 10],
      [0.6, 11],
      [3, 11],
    ],
    "brass",
    { steps: 36, tone: "hi" },
  );
  slab("counter.case", "counter", box(COUNTER), 0, COUNTER.h, "black-plastic", {
    bevel: 1.1,
    inner: Ln(k.sideSeam(box(COUNTER), 6, P, 3), { tone: "faint" }),
  });
});

const round = (key, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);
if (process.argv.includes("--module")) {
  const art = {
    width: WIDTH,
    height: HEIGHT,
    P,
    rail: RAIL.h,
    source: SOURCE,
    counter: COUNTER,
    spots: {
      source: [SOURCE.u + 15, -10, 78],
      rail: [-10, RAIL.half, RAIL.h],
      counter: [COUNTER.u1 - 12, COUNTER.x0 + 20, COUNTER.h],
    },
    bench,
  };
  const ts = `// Generated by packages/apparatus/figures/radioactive-decay/build.mjs --module. Do not edit by hand.
// The rail, the source in its lead and the counter. The physics is not here: the app takes it from
// @pa/physics.
export const DECAY_ART = ${JSON.stringify(art, round)} as const;
`;
  writeFileSync(join(HERE, "../../src/radioactive-decay/art.ts"), ts);
  console.log(`wrote art.ts ${(ts.length / 1024).toFixed(0)} KB, ${WIDTH} x ${HEIGHT}`);
}
