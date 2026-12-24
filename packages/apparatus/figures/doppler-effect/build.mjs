// A siren on a rail sledge, on a model of a test track, drawn with the Anatomy kit (../../kit): the
// board with its distances marked, the rails on their sleepers, and a buffer at each end.
//
//   node build.mjs --module   writes ../../src/doppler-effect/art.ts
//   bun page.ts               doppler-effect-light.html: the live figure, for its card picture
//   node build.mjs --audit    must end "audit passed"
//
// The figure does no physics. The siren, its waves and the microphone are drawn by the app
// (src/doppler-effect/live.tsx), because they move.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as A from "../../kit/audit.mjs";
import { compactSvg } from "../compact-svg.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));

// ---------- world: 1 unit = 0.5 m of the test track, z up ----------
// x runs toward the viewer; plans are written in (u, x) with u = -y, to the screen's right.
const W = (u, x, z) => [x, -u, z];
const plan = (u0, u1, x0, x1, r = 1) => ({ x: x0, y: -u1, w: x1 - x0, d: u1 - u0, r });

/** Units to a metre; the board reaches this far each way along the track, and to its two sides, m. */
const PER = 2;
const FIELD = { long: 100, far: -30, near: 58 };
const TOP = plan(-FIELD.long * PER - 6, FIELD.long * PER + 6, FIELD.far * PER, FIELD.near * PER, 2);
const TOP_H = 8;

const FIT = [...k.boxCorners(TOP, -TOP_H, 0), ...k.boxCorners(TOP, 0, 6)];
// From well above, so that the waves on the ground are seen round.
const CAMERA = { pad: 10, azimuth: 0, elevation: 44 };
const WIDTH = 720;
const HEIGHT = (() => {
  const trial = k.fitProjection(FIT, WIDTH, 2000, CAMERA);
  const ys = FIT.map((p) => k.iso(p, trial)[1]);
  return Math.ceil(Math.max(...ys) - Math.min(...ys) + 2 * CAMERA.pad);
})();
const P = k.fitProjection(FIT, WIDTH, HEIGHT, CAMERA);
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

// ---------- the board ----------
{
  // A line across it every 50 m, a mark every 10, and the distances along its near edge.
  const near = FIELD.near * PER;
  let [fine, bold, words] = ["", "", ""];
  for (let m = -100; m <= 100; m += 10) {
    const u = m * PER;
    if (m % 50 === 0) {
      bold += k.pathOf([at(W(u, FIELD.far * PER + 1, 0)), at(W(u, near - 14, 0))]);
      const [x, y] = at(W(u + (m === -100 ? 8 : m === 100 ? -8 : 0), near - 5, 0));
      words += `<text class="dp-number" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${Math.abs(m)} m</text>`;
    } else fine += k.pathOf([at(W(u, near - 20, 0)), at(W(u, near - 14, 0))]);
  }
  slab(
    "board",
    "board.top",
    TOP,
    -TOP_H,
    TOP_H,
    { tone: "lo" },
    {
      bevel: 0.8,
      ground: true,
      inner: Ln(k.sideSeam(TOP, -3, P, 3), { tone: "faint" }),
      extra: `<path class="dp-field" d="${fine}"/><path class="dp-field" data-bold="" d="${bold}"/>${words}`,
    },
  );
}

// ---------- the track ----------
const END = FIELD.long * PER - 4;
for (let i = 0, u = -END + 5; u <= END - 5; u += 13, i++)
  slab(
    "track",
    `track.sleeper${i}`,
    plan(u - 2, u + 2, -8, 8, 0.4),
    0,
    1.4,
    { tone: "mid" },
    { bevel: 0.2, material: "bench-wood" },
  );
for (const [name, x] of [
  ["far", -4.4],
  ["near", 4.4],
])
  slab(
    "track",
    `track.${name}`,
    plan(-END, END, x - 0.9, x + 0.9, 0.3),
    1.4,
    1.6,
    { tone: "hi" },
    { bevel: 0.2, material: "steel" },
  );

// ---------- settle, then write ----------
A.settle(R, P);
const ordered = [...R.items].sort((a, b) => a.key - b.key);
const some = (part) =>
  ordered
    .filter((i) => i.part === part)
    .map((i) => `<g class="it">${i.svg}</g>`)
    .join("");
// The waves lie on the board, under the track and all that stands on it.
const rig =
  `<g class="dp-part dp-board" data-piece="board">${some("board")}</g>` +
  `<g data-draw="waves"></g>` +
  `<g class="dp-part" data-piece="track">${some("track")}</g>` +
  `<g class="dp-part" data-piece="siren" data-draw="siren"></g>` +
  `<g class="dp-part" data-piece="microphone" data-draw="microphone"></g>` +
  `<g class="dp-part" data-piece="meter" data-draw="meter"></g>`;
const LABEL =
  "A model of a straight test track on a dark board. A red siren rides along the rails, sending out rings of sound, and a microphone hears them.";
const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label: LABEL,
  body: `<g class="dp-rig">${rig}</g>`,
  className: "dp-svg",
});
const round6 = (v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v);
const layout = { P, width: WIDTH, height: HEIGHT, per: PER, field: FIELD };
if (process.argv.includes("--module")) {
  const ts = `// Generated by packages/apparatus/figures/doppler-effect/build.mjs --module. Do not edit by hand.
// The bench's static drawing (the kit's audited items) and the layout the live layer needs. The
// physics is not here: the app takes it from @pa/physics. Points are [u, x, z]: to the right, toward
// the viewer, and up, in units of 0.5 m.
export const DOPPLER_SVG = ${JSON.stringify(compactSvg(svg))};

export const DOPPLER_LAYOUT = ${JSON.stringify(layout, (key, v) => round6(v), 2)} as const;
`;
  writeFileSync(join(HERE, "..", "..", "src", "doppler-effect", "art.ts"), ts);
  console.log("wrote art.ts", `${(ts.length / 1024).toFixed(0)} KB`, `${R.items.length} items`);
}
A.auditOrExit(R, P, {});
