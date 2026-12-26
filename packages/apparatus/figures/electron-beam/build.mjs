// The electron beam, drawn with the Anatomy kit (../../kit): what holds a deflection tube and its two
// coils, and the three supplies, for the gun, the plates and the coils. The tube is glass and the coils
// stand on both sides of it, so the live layer draws them, with the beam on its screen and the wires.
//
//   node build.mjs --module   writes ../../src/electron-beam/art.ts
//   bun page.ts               electron-beam-light.html: the live figure, for its card picture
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
const TOP = plan(-196, 196, -78, 116, 2);
/** The middle of the bulb and of the coils; the neck, with the gun in it, goes off to the left. */
const TUBE = { u: 30, z: 132, r: 66, neck: 15, from: -150 };
/** The coils' mean radius, and how far each is from the middle: half as much. */
const COIL = { r: 68, x: 34, thick: 5 };
const BOX = { x0: 66, x1: 104, h: 48 };
const GUN = { u0: -188, u1: -76, ...BOX };
const PLATES = { u0: -56, u1: 56, ...BOX };
const COILS = { u0: 76, u1: 188, ...BOX };

const FIT = [...k.boxCorners(TOP, -12, 0), W(TUBE.u, -20, TUBE.z + 76)];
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
    sorted.map((i) => `<g class="eb-part" data-kind="${i.part}">${i.svg}</g>`).join(""),
  );
}

const box = (b, r = 3) => plan(b.u0, b.u1, b.x0, b.x1, r);
const bench = drawing("bench", ({ slab }) => {
  const seams = [-30, 20, 66];
  const base = plan(TUBE.u - 52, TUBE.u + 52, -COIL.x - 12, COIL.x + 12, 3);
  const holder = plan(-128, -100, -20, 20, 2.5);
  slab("bench.top", "bench", TOP, -12, 12, "bench-wood", {
    tone: "lo",
    bevel: 1,
    ground: true,
    inner: Ln(k.sideSeam(TOP, -4, P, 3), { tone: "faint" }),
    extra:
      B.side(TOP, -12, 0, { along: "y", seed: 61 }) +
      B.wood(TOP, 0, { along: "y", seams, seed: 83, gap: 4.8 }) +
      Ln(seams.map((x) => k.lineOnTop([x, TOP.y], [x, TOP.y + TOP.d], 0, P)).join(""), {
        tone: "faint",
      }) +
      B.shade("coils", base, 0, 90, TOP) +
      B.shade("tube", holder, 0, 80, TOP) +
      B.shade("gun", box(GUN), 0, GUN.h, TOP) +
      B.shade("plates", box(PLATES), 0, PLATES.h, TOP) +
      B.shade("current", box(COILS), 0, COILS.h, TOP),
  });
  slab("coils.base", "coils", base, 0, 12, "box-wood", { bevel: 1.1 });
  for (const [i, x] of [-COIL.x, COIL.x].entries())
    for (const [j, u] of [TUBE.u - 34, TUBE.u + 34].entries())
      slab(
        `coils.post${i}${j}`,
        "coils",
        plan(u - 5, u + 5, x - 5, x + 5, 1),
        12,
        TUBE.z - Math.sqrt(COIL.r ** 2 - 34 ** 2) - COIL.thick - 12,
        "aluminium",
        { bevel: 0.5 },
      );
  slab("tube.foot", "tube", holder, 0, 7, "cast-iron", { bevel: 1.1 });
  slab("tube.post", "tube", plan(-119, -109, -7, 7, 1), 7, TUBE.z - TUBE.neck - 7, "aluminium", {
    bevel: 0.5,
  });
  for (const [name, b] of [
    ["gun", GUN],
    ["plates", PLATES],
    ["current", COILS],
  ])
    slab(`${name}.case`, name, box(b), 0, b.h, "black-plastic", {
      bevel: 1.1,
      inner: Ln(k.sideSeam(box(b), 6, P, 3), { tone: "faint" }),
    });
});

const round = (key, v) => (typeof v === "number" ? Math.round(v * 1e5) / 1e5 : v);
if (process.argv.includes("--module")) {
  const spot = (b) => [b.u0 + 20, b.x0 + 18, b.h];
  const art = {
    width: WIDTH,
    height: HEIGHT,
    P,
    tube: TUBE,
    coil: COIL,
    boxes: { gun: GUN, plates: PLATES, current: COILS },
    spots: { gun: spot(GUN), plates: spot(PLATES), current: spot(COILS) },
    bench,
  };
  const ts = `// Generated by packages/apparatus/figures/electron-beam/build.mjs --module. Do not edit by hand.
// The bench, what holds the tube and the coils, and the three supplies. The physics is not here: the
// app takes it from @pa/physics.
export const BEAM_ART = ${JSON.stringify(art, round)} as const;
`;
  writeFileSync(join(HERE, "../../src/electron-beam/art.ts"), ts);
  console.log(`wrote art.ts ${(ts.length / 1024).toFixed(0)} KB, ${WIDTH} x ${HEIGHT}`);
}
