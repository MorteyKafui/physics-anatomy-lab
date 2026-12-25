// Ice to steam, drawn with the Anatomy kit (../../kit): a heater with its plate, a supply that shows the
// power and the energy it has given, a stand that holds a probe, and a thermometer. The beaker, what is
// in it, the probe and the wires change with the set-up, so the live layer draws them.
//
//   node build.mjs --module   writes ../../src/ice-to-steam/art.ts
//   bun page.ts               ice-to-steam-light.html: the live figure, for its card picture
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
const TOP = plan(-196, 196, -104, 92, 2);
const HEATER = { u0: -62, u1: 62, x0: -60, x1: 66, h: 34 };
const PLATE = { r: 54, z: 34, h: 5 };
const SUPPLY = { u0: -188, u1: -82, x0: -34, x1: 16, h: 66 };
const METER = { u0: 88, u1: 184, x0: -34, x1: 10, h: 54 };
const POST = { u: 14, x: -84, h: 262 };
const ARM = { z: 234 };

const FIT = [...k.boxCorners(TOP, -12, 0), W(POST.u, POST.x, POST.h + 4)];
const CAMERA = { pad: 10, azimuth: 24, elevation: 24 };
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
    sorted.map((i) => `<g class="is-part" data-kind="${i.part}">${i.svg}</g>`).join(""),
  );
}

const box = (b, r = 3) => plan(b.u0, b.u1, b.x0, b.x1, r);
const bench = drawing("bench", ({ slab, turned }) => {
  const seams = [-48, 8, 60];
  const foot = plan(POST.u - 40, POST.u + 40, POST.x - 14, POST.x + 14, 3);
  slab("bench.top", "bench", TOP, -12, 12, "bench-wood", {
    tone: "lo",
    bevel: 1,
    ground: true,
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -12, 0, { along: "y", seed: 61 }) +
      B.wood(TOP, 0, { along: "y", seams, seed: 53, gap: 4.8 }) +
      Ln(seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      B.shade("heater", box(HEATER), 0, 90, TOP) +
      B.shade("supply", box(SUPPLY), 0, SUPPLY.h, TOP) +
      B.shade("thermometer", box(METER), 0, METER.h, TOP) +
      B.shade("stand", foot, 0, 60, TOP),
  });
  slab("stand.foot", "stand", foot, 0, 8, "cast-iron", { bevel: 1.2 });
  turned(
    "stand.rod",
    "stand",
    W(POST.u, POST.x, 8),
    UP,
    [
      [0, 4.2],
      [POST.h - 8, 4.2],
      [POST.h - 6, 3],
    ],
    "chrome",
    { steps: 20, tone: "hi" },
  );
  slab("heater.case", "heater", box(HEATER, 5), 0, HEATER.h, "enamel", {
    bevel: 1.4,
    inner: Ln(k.sideSeam(box(HEATER, 5), 8, P, 3), { tone: "faint" }),
  });
  turned(
    "heater.plate",
    "heater",
    W(0, 0, PLATE.z),
    UP,
    [
      [0, PLATE.r - 1.4],
      [1.4, PLATE.r],
      [PLATE.h, PLATE.r],
    ],
    "black-iron",
    { steps: 60 },
  );
  for (const [name, b] of [
    ["supply", SUPPLY],
    ["thermometer", METER],
  ])
    slab(`${name}.case`, name, box(b), 0, b.h, "black-plastic", {
      bevel: 1.1,
      inner: Ln(k.sideSeam(box(b), 6, P, 3), { tone: "faint" }),
    });
});
/** The arm is over the beaker, in front of the rod. */
const arm = drawing("arm", ({ slab, turned }) => {
  slab(
    "arm.bar",
    "stand",
    plan(POST.u - 5, POST.u + 5, POST.x + 4.6, 10, 1.5),
    ARM.z,
    8,
    "aluminium",
    {
      bevel: 0.8,
      ground: true,
    },
  );
  turned(
    "arm.grip",
    "stand",
    W(POST.u, 0, ARM.z - 9),
    UP,
    [
      [0, 4],
      [1, 5],
      [9, 5],
    ],
    "black-plastic",
    { steps: 20 },
  );
});

const round = (key, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);
if (process.argv.includes("--module")) {
  const art = {
    width: WIDTH,
    height: HEIGHT,
    P,
    plate: PLATE.z + PLATE.h,
    supply: SUPPLY,
    meter: METER,
    heater: HEATER,
    probe: [POST.u, 0, ARM.z - 9],
    spots: {
      supply: [SUPPLY.u0 + 24, SUPPLY.x0 + 20, SUPPLY.h],
      heater: [HEATER.u1 - 6, HEATER.x1 - 20, HEATER.h],
      thermometer: [METER.u1 - 20, METER.x0 + 20, METER.h],
      stand: [POST.u, POST.x, POST.h],
    },
    bench,
    armArt: arm,
  };
  const ts = `// Generated by packages/apparatus/figures/ice-to-steam/build.mjs --module. Do not edit by hand.
// The heater, its supply, the stand and the thermometer, and the arm over the beaker. The physics is
// not here: the app takes it from @pa/physics.
export const ICE_ART = ${JSON.stringify(art, round)} as const;
`;
  writeFileSync(join(HERE, "../../src/ice-to-steam/art.ts"), ts);
  console.log(`wrote art.ts ${(ts.length / 1024).toFixed(0)} KB, ${WIDTH} x ${HEIGHT}`);
}
