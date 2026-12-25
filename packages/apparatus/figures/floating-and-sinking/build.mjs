// Floating and sinking, drawn with the Anatomy kit (../../kit): a balance on a wooden worktop, and a tall
// stand whose arm holds a newtonmeter over it. The beaker on the pan, its liquid, the block and the
// thread change with the set-up, so the live layer draws them, and what the two screens show.
//
//   node build.mjs --module   writes ../../src/floating-and-sinking/art.ts
//   bun page.ts               floating-and-sinking-light.html: the live figure, for its card picture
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
const TOP = plan(-150, 150, -122, 118, 2);
const SCALE = { u0: -86, u1: 86, x0: -78, x1: 104, h: 28 };
const PAN = { r: 76, z: 34, h: 3 };
const POST = { u: 0, x: -100, h: 372 };
/** The newtonmeter hangs over the middle of the pan, its hook at `hook`. */
const METER = { half: 17, x0: -10, x1: 10, z0: 262, z1: 336, hook: 250 };
const ARM = { z: 344 };

const FIT = [...k.boxCorners(TOP, -12, 0), W(0, POST.x, POST.h + 4)];
const CAMERA = { pad: 10, azimuth: 24, elevation: 24 };
const WIDTH = 620;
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
    sorted.map((i) => `<g class="fl-part" data-kind="${i.part}">${i.svg}</g>`).join(""),
  );
}

const box = (b, r = 3) => plan(b.u0, b.u1, b.x0, b.x1, r);
const bench = drawing("bench", ({ slab, turned }) => {
  const seams = [-62, 0, 60];
  const foot = plan(-46, 46, POST.x - 16, POST.x + 14, 3);
  slab("bench.top", "bench", TOP, -12, 12, "bench-wood", {
    tone: "lo",
    bevel: 1,
    ground: true,
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -12, 0, { along: "y", seed: 61 }) +
      B.wood(TOP, 0, { along: "y", seams, seed: 41, gap: 4.8 }) +
      Ln(seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      B.shade("balance", box(SCALE), 0, 90, TOP) +
      B.shade("stand", foot, 0, 60, TOP),
  });
  slab("stand.foot", "stand", foot, 0, 8, "cast-iron", { bevel: 1.2 });
  turned(
    "stand.rod",
    "stand",
    W(POST.u, POST.x, 8),
    UP,
    [
      [0, 4.4],
      [POST.h - 8, 4.4],
      [POST.h - 6, 3.2],
    ],
    "chrome",
    { steps: 20, tone: "hi" },
  );
  slab("balance.case", "balance", box(SCALE, 6), 0, SCALE.h, "screen-white", {
    bevel: 1.4,
    inner: Ln(k.sideSeam(box(SCALE, 6), 7, P, 3), { tone: "faint" }),
  });
  slab("balance.window", "balance", plan(-44, 32, 78, 98, 1), SCALE.h, 0.6, "lcd", {
    tone: "hi",
    bevel: 0,
  });
  slab("balance.zero", "balance", plan(46, 66, 81, 95, 3), SCALE.h, 2, "red-plastic", {
    bevel: 0.6,
  });
  turned(
    "balance.neck",
    "balance",
    W(0, 0, SCALE.h),
    UP,
    [
      [0, 22],
      [PAN.z - SCALE.h, 22],
    ],
    "black-plastic",
    { steps: 28 },
  );
  turned(
    "balance.pan",
    "balance",
    W(0, 0, PAN.z),
    UP,
    [
      [0, PAN.r - 1],
      [1, PAN.r],
      [PAN.h, PAN.r],
    ],
    "steel",
    { steps: 60, tone: "hi" },
  );
});
/** The arm and the newtonmeter are in front of the rod and over everything on the pan. */
const arm = drawing("arm", ({ slab, turned }) => {
  slab("arm.bar", "stand", plan(-6, 6, POST.x + 4.8, 14, 1.5), ARM.z, 9, "aluminium", {
    bevel: 0.8,
    ground: true,
  });
  turned(
    "meter.stem",
    "newtonmeter",
    W(0, 0, METER.z1),
    UP,
    [
      [0, 3],
      [ARM.z - METER.z1, 3],
    ],
    "steel",
    { steps: 16 },
  );
  slab(
    "meter.case",
    "newtonmeter",
    plan(-METER.half, METER.half, METER.x0, METER.x1, 3),
    METER.z0,
    METER.z1 - METER.z0,
    "enamel",
    { bevel: 1 },
  );
  turned(
    "meter.hook",
    "newtonmeter",
    W(0, 0, METER.hook),
    UP,
    [
      [0, 1.2],
      [3, 2.4],
      [METER.z0 - METER.hook, 2.4],
    ],
    "steel",
    { steps: 16 },
  );
});

const round = (key, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);
if (process.argv.includes("--module")) {
  const art = {
    width: WIDTH,
    // Room under the bench for the buttons that stand over the foot of the stage.
    height: HEIGHT + 48,
    P,
    pan: PAN.z + PAN.h,
    scale: SCALE,
    meter: METER,
    spots: {
      newtonmeter: [METER.half, METER.x0, METER.z1],
      balance: [70, 40, SCALE.h],
      stand: [POST.u, POST.x, POST.h],
    },
    bench,
    armArt: arm,
  };
  const ts = `// Generated by packages/apparatus/figures/floating-and-sinking/build.mjs --module. Do not edit by hand.
// The balance and the stand, and the arm with its newtonmeter over them. The physics is not here: the
// app takes it from @pa/physics.
export const FLOAT_ART = ${JSON.stringify(art, round)} as const;
`;
  writeFileSync(join(HERE, "../../src/floating-and-sinking/art.ts"), ts);
  console.log(`wrote art.ts ${(ts.length / 1024).toFixed(0)} KB, ${WIDTH} x ${HEIGHT}`);
}
