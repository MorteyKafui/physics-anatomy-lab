// The force on a wire, drawn with the Anatomy kit (../../kit): a digital balance on a wooden worktop, a
// stand whose arm reaches over it to hold the wire, and a supply that shows its current. The magnets
// on the balance's pan, the wire itself and its leads change with the set-up, so the live layer draws
// them.
//
//   node build.mjs --module   writes ../../src/force-on-a-wire/art.ts
//   bun page.ts               force-on-a-wire-light.html: the live figure, for its card picture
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
const TOP = plan(-170, 170, -112, 112, 2);
/** The balance stands in the middle, its display at the front. */
const SCALE = { u0: -66, u1: 66, x0: -58, x1: 92, h: 26 };
const PAN = { r: 52, z: SCALE.h + 7, h: 3 };
const POST = { u: 6, x: -88, h: 178 };
const ARM = { z: 160, to: -4 };
const SUPPLY = { u0: -160, u1: -92, x0: -86, x1: -22, h: 38 };

const FIT = [...k.boxCorners(TOP, -12, 0), W(POST.u, POST.x, POST.h + 6)];
const CAMERA = { pad: 10, azimuth: 24, elevation: 28 };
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
    sorted.map((i) => `<g class="fw-part" data-kind="${i.part}">${i.svg}</g>`).join(""),
  );
}
const digits = (o, first, name, size) =>
  k
    .faceTextSvg(planeMatrix(o, [0, -1, 0], [1, 0, 0]), first, { size, tone: "hi", anchor: "end" })
    .replace("<text", `<text data-digits="${name}"`);

const bench = drawing("bench", ({ slab, turned }) => {
  const seams = [-56, 0, 56];
  const scale = plan(SCALE.u0, SCALE.u1, SCALE.x0, SCALE.x1, 6);
  const supply = plan(SUPPLY.u0, SUPPLY.u1, SUPPLY.x0, SUPPLY.x1, 2.5);
  const foot = plan(POST.u - 34, POST.u + 34, POST.x - 16, POST.x + 18, 3);
  slab("bench.top", "bench", TOP, -12, 12, "bench-wood", {
    tone: "lo",
    bevel: 1,
    ground: true,
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -12, 0, { along: "y", seed: 61 }) +
      B.wood(TOP, 0, { along: "y", seams, seed: 17, gap: 4.6 }) +
      Ln(seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      B.shade("balance", scale, 0, SCALE.h, TOP) +
      B.shade("supply", supply, 0, SUPPLY.h, TOP) +
      B.shade("stand", foot, 0, 60, TOP),
  });
  // The stand: a foot, a rod and an arm over the pan, which ends in the block that holds the wire.
  slab("stand.foot", "stand", foot, 0, 7, "cast-iron", { bevel: 1.2 });
  turned(
    "stand.rod",
    "stand",
    W(POST.u, POST.x, 7),
    UP,
    [
      [0, 4],
      [POST.h - 7, 4],
      [POST.h - 5, 3],
    ],
    "chrome",
    {
      steps: 20,
      tone: "hi",
    },
  );
  slab("balance.case", "balance", scale, 0, SCALE.h, "screen-white", {
    bevel: 1.4,
    inner: Ln(k.sideSeam(scale, 7, P, 3), { tone: "faint" }),
  });
  slab("balance.window", "balance", plan(-44, 26, 62, 84, 1), SCALE.h, 0.6, "lcd", {
    tone: "hi",
    bevel: 0,
    extra: digits(W(22, 78.6, SCALE.h + 0.6), "0.00 g", "grams", 16),
  });
  slab("balance.zero", "balance", plan(36, 56, 66, 80, 3), SCALE.h, 2, "red-plastic", {
    bevel: 0.6,
  });
  turned(
    "balance.neck",
    "balance",
    W(0, 0, SCALE.h),
    UP,
    [
      [0, 16],
      [PAN.z - SCALE.h, 16],
    ],
    "black-plastic",
    {
      steps: 24,
    },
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
    { steps: 56, tone: "hi" },
  );
  slab("supply.case", "supply", supply, 0, SUPPLY.h, "black-plastic", {
    bevel: 0.9,
    inner: Ln(k.sideSeam(supply, 8, P, 3), { tone: "faint" }),
  });
  slab(
    "supply.window",
    "supply",
    plan(SUPPLY.u0 + 7, SUPPLY.u1 - 7, SUPPLY.x1 - 28, SUPPLY.x1 - 7, 0.6),
    SUPPLY.h,
    0.5,
    "lcd",
    {
      tone: "hi",
      bevel: 0,
      extra: digits(W(SUPPLY.u1 - 10, SUPPLY.x1 - 12, SUPPLY.h + 0.5), "0.0 A", "amps", 15),
    },
  );
  for (const [i, u] of [SUPPLY.u0 + 14, SUPPLY.u1 - 14].entries())
    turned(
      `supply.post${i}`,
      "supply",
      W(u, SUPPLY.x0 + 14, SUPPLY.h),
      UP,
      [
        [0, 3.6],
        [6, 3.6],
        [6.8, 2.8],
      ],
      i ? "black-plastic" : "red-plastic",
      { steps: 18, tone: "hi" },
    );
});
/** The arm is in front of the stand and over everything on the pan. */
const arm = drawing("arm", ({ slab }) => {
  slab(
    "arm.bar",
    "stand",
    plan(POST.u - 9, POST.u + 9, POST.x + 4.4, ARM.to - 8, 1.5),
    ARM.z,
    10,
    "aluminium",
    {
      bevel: 0.8,
      ground: true,
    },
  );
  slab(
    "arm.block",
    "stand",
    plan(-13, 25, ARM.to - 8, ARM.to + 12, 2),
    ARM.z - 3,
    15,
    "black-plastic",
    {
      bevel: 0.9,
      ground: true,
    },
  );
});

const round = (key, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);
if (process.argv.includes("--module")) {
  const art = {
    width: WIDTH,
    height: HEIGHT,
    P,
    pan: PAN.z + PAN.h,
    arm: ARM.z - 3,
    posts: [SUPPLY.u0 + 14, SUPPLY.u1 - 14].map((u) => [u, SUPPLY.x0 + 14, SUPPLY.h + 6]),
    spots: {
      balance: [46, 60, SCALE.h],
      supply: [(SUPPLY.u0 + SUPPLY.u1) / 2, SUPPLY.x0 + 20, SUPPLY.h],
      stand: [POST.u, POST.x, POST.h],
    },
    bench,
    armArt: arm,
  };
  const ts = `// Generated by packages/apparatus/figures/force-on-a-wire/build.mjs --module. Do not edit by hand.
// The balance, the stand and the supply, and the arm over them. The physics is not here: the app takes
// it from @pa/physics.
export const WIRE_ART = ${JSON.stringify(art, round)} as const;
`;
  writeFileSync(join(HERE, "../../src/force-on-a-wire/art.ts"), ts);
  console.log(`wrote art.ts ${(ts.length / 1024).toFixed(0)} KB, ${WIDTH} x ${HEIGHT}`);
}
