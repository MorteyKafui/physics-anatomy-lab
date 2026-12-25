// The photoelectric effect, drawn with the Anatomy kit (../../kit): a vacuum tube on two stands, a lamp
// that shines into it from a stand of its own, a supply and a meter for tiny currents. The glass, the
// two plates in it, the light and the wires change with the set-up, so the live layer draws them.
//
//   node build.mjs --module   writes ../../src/photoelectric-effect/art.ts
//   bun page.ts               photoelectric-effect-light.html: the live figure, for its card picture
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
const TOP = plan(-196, 196, -100, 96, 2);
/** The tube's middle over the bench, its radius, and how far it goes to each side. */
const TUBE = { z: 122, r: 40, half: 100 };
/** The plate the light falls on, and the lamp that points at it. */
const PLATE = { u: 58 };
const LAMP = { u: -52, z: 262, back: 62 };
const POST = { u: -96, x: -64, h: 330 };
const SUPPLY = { u0: -186, u1: -80, x0: 34, x1: 80, h: 58 };
const METER = { u0: 86, u1: 186, x0: 34, x1: 78, h: 50 };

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
    sorted.map((i) => `<g class="pe-part" data-kind="${i.part}">${i.svg}</g>`).join(""),
  );
}

const box = (b, r = 3) => plan(b.u0, b.u1, b.x0, b.x1, r);
const HOLDERS = [-78, 78];
/** The way the lamp points: from its mouth to the middle of the plate, in the tube's own plane. */
const AIM = (() => {
  const v = [0, -(PLATE.u - LAMP.u), TUBE.z - LAMP.z];
  const long = Math.hypot(...v);
  return v.map((n) => n / long);
})();
const along = (far) => W(LAMP.u, 0, LAMP.z).map((v, i) => v + AIM[i] * far);
const bench = drawing("bench", ({ slab, turned }) => {
  const seams = [-46, 4, 56];
  const foot = plan(POST.u - 38, POST.u + 38, POST.x - 16, POST.x + 16, 3);
  slab("bench.top", "bench", TOP, -12, 12, "bench-wood", {
    tone: "lo",
    bevel: 1,
    ground: true,
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -12, 0, { along: "y", seed: 61 }) +
      B.wood(TOP, 0, { along: "y", seams, seed: 67, gap: 4.8 }) +
      Ln(seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      HOLDERS.map((u) => B.shade("tube", plan(u - 15, u + 15, -24, 24, 2.5), 0, 80, TOP)).join("") +
      B.shade("supply", box(SUPPLY), 0, SUPPLY.h, TOP) +
      B.shade("meter", box(METER), 0, METER.h, TOP) +
      B.shade("lamp", foot, 0, 60, TOP),
  });
  slab("lamp.foot", "lamp", foot, 0, 8, "cast-iron", { bevel: 1.2 });
  turned(
    "lamp.rod",
    "lamp",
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
  for (const [i, u] of HOLDERS.entries()) {
    slab(`tube.foot${i}`, "tube", plan(u - 15, u + 15, -24, 24, 2.5), 0, 6, "cast-iron", {
      bevel: 1,
    });
    slab(
      `tube.post${i}`,
      "tube",
      plan(u - 4, u + 4, -11, 11, 1),
      6,
      TUBE.z - TUBE.r - 6,
      "aluminium",
      { bevel: 0.5 },
    );
  }
  for (const [name, b] of [
    ["supply", SUPPLY],
    ["meter", METER],
  ])
    slab(`${name}.case`, name, box(b), 0, b.h, "black-plastic", {
      bevel: 1.1,
      inner: Ln(k.sideSeam(box(b), 6, P, 3), { tone: "faint" }),
    });
});
/** The lamp is over the tube: an arm from its rod, and a can that points at the plate. */
const lamp = drawing("lamp", ({ slab, turned }) => {
  const back = along(-LAMP.back);
  slab(
    "lamp.arm",
    "lamp",
    plan(POST.u - 5, POST.u + 5, POST.x + 4.6, 6, 1.5),
    back[2] - 4,
    8,
    "aluminium",
    { bevel: 0.8, ground: true },
  );
  turned(
    "lamp.can",
    "lamp",
    back,
    AIM,
    [
      [0, 12],
      [3, 17],
      [44, 17],
      [46, 20],
      [LAMP.back, 20],
    ],
    "black-plastic",
    { steps: 40, ground: true },
  );
});

const round = (key, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);
if (process.argv.includes("--module")) {
  const art = {
    width: WIDTH,
    height: HEIGHT,
    P,
    tube: TUBE,
    plate: PLATE,
    lamp: { u: LAMP.u, z: LAMP.z, aim: [-AIM[1], AIM[2]] },
    supply: SUPPLY,
    meter: METER,
    spots: {
      lamp: [LAMP.u - 34, 0, LAMP.z + 62],
      supply: [SUPPLY.u0 + 26, SUPPLY.x0 + 20, SUPPLY.h],
      meter: [METER.u1 - 20, METER.x0 + 20, METER.h],
    },
    bench,
    lampArt: lamp,
  };
  const ts = `// Generated by packages/apparatus/figures/photoelectric-effect/build.mjs --module. Do not edit by hand.
// The bench, the tube's stands, the supply and the meter, and the lamp over them. The physics is not
// here: the app takes it from @pa/physics.
export const PHOTO_ART = ${JSON.stringify(art, round)} as const;
`;
  writeFileSync(join(HERE, "../../src/photoelectric-effect/art.ts"), ts);
  console.log(`wrote art.ts ${(ts.length / 1024).toFixed(0)} KB, ${WIDTH} x ${HEIGHT}`);
}
