// Things on the Ohm's law shelf that the practical does not need, drawn with the Anatomy kit in
// the bench's camera: a slide rheostat, a centre-zero galvanometer and a torch bulb in its holder.
// Each is a small figure of its own, in real materials.
//
//   node shelf.mjs            writes ../../src/ohms-law-shelf-art.ts and shelf.html (to look at)
//   node shelf.mjs --audit    must end "audit passed" for every figure
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import * as A from "../../kit/audit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const CAMERA = { pad: 12, azimuth: 22, elevation: 38 };
const W = 200;
const H = 200;
const S = (paths, style) => k.solidSvg(paths, style);
const Ln = (d, style) => k.lineSvg(d, style);
const ACROSS = [0, -1, 0];
const mat = (m, svg) => `<g data-material="${m}">${svg}</g>`;

/** One figure: drawing steps given the projection and a recorder, fitted to its points. */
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

/** A knurled brass terminal on a surface at z. */
function terminal(P, put, name, x, y, z) {
  put(
    `${name}.stud`,
    [x, y, z + 1.5],
    mat("brass", S(k.cylinder(x, y, 1.6, z, 3, P, 14), { tone: "mid" })),
    [A.cylinder(x, y, 1.6, z, 3, { name: `${name}.stud` })],
  );
  put(
    `${name}.cap`,
    [x, y, z + 5],
    mat(
      "brass",
      S(k.cylinder(x, y, 3.4, z + 3, 4.2, P, 22, 0.4), { tone: "mid" }) +
        Ln(k.knurl(x, y, 3.4, z + 3.4, z + 6.6, 20, P), { tone: "lo" }),
    ),
    [A.cylinder(x, y, 3.4, z + 3, 4.2, { name: `${name}.cap` })],
  );
}

// A slide rheostat: an enamelled coil on a tube between two end plates, a square bar above it with
// a sliding contact, a terminal at each end of the coil and one on the bar.
const rheostat = figure(
  [
    [-30, -80, 0],
    [30, 80, 0],
    [0, 0, 50],
  ],
  (P, put) => {
    for (const y of [-74, 66]) {
      const p = { x: -16, y, w: 32, d: 8, r: 1 };
      put(
        `stand.end${y}`,
        [0, y + 4, 22],
        mat("black-plastic", S(k.slabOf(p, 0, 44, P, 3, 0.5), { tone: "mid" })),
        [A.slab(p, 0, 44, { name: `stand.end${y}`, ground: true }, 3)],
      );
    }
    const F = G.frameAlong([0, 66, 22], [0, -1, 0]);
    const len = 132;
    const turns = [];
    for (let s = 3; s < len - 2; s += 2.2)
      turns.push(G.arcOf(F, s, 12.2, P, { from: 0.2, to: 3.0 }));
    put(
      "coil",
      [0, 0, 22],
      mat("enamel", S(G.disc(0, len, 12, F, P), { tone: "hi" })) +
        mat("constantan", Ln(turns.join(""), { tone: "mid" })),
      [A.disc(F, 0, len, 12, { name: "coil" })],
    );
    const bar = { x: -3, y: -66, w: 6, d: 132, r: 0.5 };
    put("bar", [0, 0, 41], mat("steel", S(k.slabOf(bar, 38, 6, P, 2, 0.3), { tone: "mid" })), [
      A.slab(bar, 38, 6, { name: "bar" }, 2),
    ]);
    const slider = { x: -7, y: -10, w: 14, d: 12, r: 1 };
    put(
      "slider",
      [0, -4, 46],
      mat("brass", S(k.slabOf(slider, 44, 4, P, 3, 0.5), { tone: "mid" })),
      [A.slab(slider, 44, 4, { name: "slider" }, 3)],
    );
    put(
      "slider.knob",
      [0, -4, 51],
      mat("black-plastic", S(k.cylinder(0, -4, 4, 48, 6, P, 20), { tone: "mid" })),
      [A.cylinder(0, -4, 4, 48, 6, { name: "slider.knob" })],
    );
    terminal(P, put, "t1", 8, -70, 44);
    terminal(P, put, "t2", 8, 70, 44);
  },
);

// A centre-zero galvanometer: the same black case as the meters, its needle upright at zero.
const galvanometer = figure(
  [
    [-36, -40, 0],
    [36, 40, 0],
    [0, 0, 50],
  ],
  (P, put) => {
    const F = G.frameOf([0, 37, 0], ACROSS, [1, 0, 0], [0, 0, 1]);
    const poly = [
      [-33, 0],
      [33, 0],
      [33, 14],
      [17, 14],
      [-27, 46],
      [-33, 46],
    ];
    put(
      "stand.case",
      [0, 0, 20],
      mat("black-plastic", S(G.prismOf(F, poly, 0, 74, P), { tone: "mid" })),
      [A.prism(F, poly, 0, 74, { name: "stand.case", ground: true })],
    );
    const lo = [17, 0, 14];
    const hi = [-27, 0, 46];
    const L = Math.hypot(hi[0] - lo[0], hi[2] - lo[2]);
    const up = [(hi[0] - lo[0]) / L, 0, (hi[2] - lo[2]) / L];
    const normal = [up[2], 0, -up[0]];
    const on = (a, b, lift = 0) => [
      lo[0] + up[0] * b + normal[0] * lift,
      lo[1] - a,
      lo[2] + up[2] * b + normal[2] * lift,
    ];
    const dialF = G.frameOf(lo, normal, ACROSS, up);
    const dial = [
      [-30, 4],
      [30, 4],
      [30, L - 4],
      [-30, L - 4],
    ];
    const pivot = on(0, 8, 0.8);
    const dir = (a) => [up[0] * Math.sin(a), -Math.cos(a), up[2] * Math.sin(a)];
    const ticks = [];
    for (let i = -10; i <= 10; i++) {
      const a = Math.PI / 2 + (i * 0.1 * 58 * Math.PI) / 180;
      const r0 = i % 5 === 0 ? 22 : 23.6;
      ticks.push(
        k.pathOf(
          [r0, 26].map((r) => {
            const d = dir(a);
            return k.iso([pivot[0] + d[0] * r, pivot[1] + d[1] * r, pivot[2] + d[2] * r], P);
          }),
        ),
      );
    }
    const tip = (() => {
      const d = dir(Math.PI / 2);
      return k.iso([pivot[0] + d[0] * 24, pivot[1] + d[1] * 24, pivot[2] + d[2] * 24], P);
    })();
    put(
      "dial",
      on(0, L / 2, 0.4),
      mat(
        "enamel",
        S(G.prismOf(dialF, dial, 0, 0.8, P), { tone: "hi", flat: true }) +
          Ln(ticks.join(""), { tone: "lo" }) +
          `<path class="pa-needle" d="M${k.iso(pivot, P).join(" ")}L${tip.join(" ")}"/>`,
      ),
      [A.prism(dialF, dial, 0, 0.8, { name: "dial" })],
    );
    terminal(P, put, "t1", 25, 18, 14);
    terminal(P, put, "t2", 25, -18, 14);
  },
);

// A torch bulb in its holder: a black base with two terminals and a brass socket, the glass bulb.
const bulb = figure(
  [
    [-24, -30, 0],
    [24, 30, 0],
    [0, 0, 52],
  ],
  (P, put) => {
    const base = { x: -18, y: -26, w: 36, d: 52, r: 2 };
    put(
      "stand.base",
      [0, 0, 3.5],
      mat("black-plastic", S(k.slabOf(base, 0, 7, P, 3, 0.6), { tone: "mid" })),
      [A.slab(base, 0, 7, { name: "stand.base", ground: true }, 3)],
    );
    put(
      "socket",
      [0, 0, 13],
      mat(
        "brass",
        S(k.cylinder(0, 0, 6, 7, 12, P, 28, 0.4), { tone: "mid" }) +
          Ln([10, 13, 16].map((z) => k.sideArc(0, 0, 6, z, P, 20)).join(""), { tone: "lo" }),
      ),
      [A.cylinder(0, 0, 6, 7, 12, { name: "socket" })],
    );
    const F = G.frameAlong([0, 0, 19], [0, 0, 1]);
    const glass = [
      [0, 4.4],
      [6, 5.6, 1],
      [14, 9, 1],
      [22, 8, 1],
      [28, 4, 1],
      [30, 0.5, 1],
    ];
    put("bulb", [0, 0, 32], mat("enamel", S(G.solidOf(glass, F, P), { tone: "hi" })), [
      A.solid(F, glass, { name: "bulb" }),
    ]);
    terminal(P, put, "t1", 0, -19, 7);
    terminal(P, put, "t2", 0, 19, 7);
  },
);

const items = { rheostat, galvanometer, bulb };
const ts = `// Generated by packages/apparatus/figures/ohms-law/shelf.mjs from the Anatomy kit. Do not edit.

/** The distractors on the Ohm's law apparatus shelf, each a ${W} × ${H} figure. */
export const OHMS_LAW_SHELF_ART = {
  width: ${W},
  height: ${H},
  items: ${JSON.stringify(items)},
} as const;

export type OhmsLawShelfDistractor = keyof typeof OHMS_LAW_SHELF_ART.items;
`;
writeFileSync(join(HERE, "..", "..", "src", "ohms-law-shelf-art.ts"), ts);
const css = readFileSync(
  join(HERE, "..", "..", "..", "ui", "src", "materials.css"),
  "utf8",
).replace(/:root:not\(\[data-colour="line"\]\)/, ":root");
const page = k.pageHtml({
  title: "Shelf",
  body: `<style>${css}.pa-needle{stroke:#111;stroke-width:.8}</style><div style="display:flex;gap:16px">${Object.values(
    items,
  )
    .map(
      (b) =>
        `<div style="width:200px">${k.figureSvg({ width: W, height: H, label: "", body: b })}</div>`,
    )
    .join("")}</div>`,
  width: 700,
});
writeFileSync(join(HERE, "shelf.html"), page);
console.log("wrote ohms-law-shelf-art.ts", `${(ts.length / 1024).toFixed(0)} KB`);
