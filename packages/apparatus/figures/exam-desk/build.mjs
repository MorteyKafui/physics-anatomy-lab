// The exam desk on the homepage (design/mockups/redesign/home.html, ADR 0062), drawn with the
// Anatomy kit: a question paper, a clock whose face carries the hour's eight parts, an open answer
// script, a bell, a calculator, a ruler and a pencil. The script fills in as the clock's hand
// passes each part (src/exam-desk/live.tsx). The parts, their minutes, the readings and the line
// are the lab's own.
//
//   bun figures/exam-desk/build.mjs     writes src/exam-desk/art.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { fitLine } from "../../../analysis/src/index.ts";
import { benchPeriod, EXAM_PARTS } from "../../../experiments/src/index.ts";
import * as k from "../../kit/iso-kit.mjs";
import * as G from "../../kit/lathe.mjs";
import { compactSvg } from "../compact-svg.mjs";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "../../src/exam-desk/art.ts");

// Six lengths, 20 swings each, as the lab's bench times them at g = 9.81 m/s² and as a candidate
// would write them down.
const rows = [0.5, 0.6, 0.7, 0.8, 0.9, 1.0].map((l) => {
  const t = (20 * benchPeriod(9.81, l)).toFixed(2);
  const T = (Number(t) / 20).toFixed(3);
  return { l: l.toFixed(3), t, T, T2: (Number(T) ** 2).toFixed(2) };
});
const best = fitLine(rows.map((r) => ({ x: Number(r.l), y: Number(r.T2) })));
const DATA = {
  rows,
  slope: best.slope,
  intercept: best.intercept,
  g: (4 * Math.PI ** 2) / best.slope,
  x0: 0.4,
  x1: 1.1,
  y0: 1.5,
  y1: 4.5,
  parts: EXAM_PARTS,
};

const W = 900,
  H = 640;
const BOARD = { x: -206, y: -138, w: 412, d: 276, r: 5 };
const BH = 15;
const SCRIPT = { x: -146, y: -34, w: 252, d: 140, r: 1.5 };
const PAPER = { x: -188, y: -128, w: 118, d: 86, r: 1 };
const CLOCK = [34, -92];
const CR = 42,
  CT = 16,
  CZ = 52;
const FACE_Y = CLOCK[1] + CT / 2;

const P = k.fitProjection(
  [...k.boxCorners(BOARD, -BH - 8, 0), [CLOCK[0], CLOCK[1], CZ + CR + 14]],
  W,
  H,
  { pad: 26, azimuth: 45, elevation: 37 },
);
const S = (paths, style = {}) => k.solidSvg(paths, { tone: "mid", ...style });
const L = (d, style = {}) => k.lineSvg(d, { tone: "lo", ...style });
const D = (pts, style = {}) => k.dotsSvg(pts, { size: 0.5, ...style });
const at = (p) => k.iso(p, P);
const mat = (name, ...parts) => `<g data-material="${name}">${parts.join("")}</g>`;
const shadow = (plan, z = 0, h = 0.1, blur = 4) =>
  `<path class="iso-halo" d="${k.haloOf(plan, z, h, P)}" style="filter:blur(${blur}px)"/>`;
const f = (n) => +n.toFixed(2);

// ---------- the board ----------
function board() {
  const feet = k
    .corners(BOARD, 26)
    .sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
  const o = [`<path class="iso-halo" d="${k.haloOf(BOARD, -BH - 8, BH, P)}"/>`];
  o.push(mat("black-plastic", ...feet.map(([x, y]) => S(k.cylinder(x, y, 9, -BH - 8, 8, P, 28)))));
  const seams = [-72, 0, 70]
    .map((y) => k.lineOnTop([BOARD.x, y], [BOARD.x + BOARD.w, y], 0, P))
    .join("");
  // Plank joints run edge to edge and carry on down the end grain.
  const ends = [-72, 0, 70]
    .map((y) => k.segment([BOARD.x + BOARD.w, y, 0], [BOARD.x + BOARD.w, y, -BH], P))
    .join("");
  o.push(
    mat(
      "bench-wood",
      S(k.slabOf(BOARD, -BH, BH, P, 6, 1.4)),
      L(seams, { tone: "faint" }),
      L(ends, { tone: "lo" }),
      L(
        [-52, 90]
          .map((y) =>
            k.planOutline(
              { x: BOARD.x + 30 + (y > 0 ? 190 : 0), y: y - 118 + 90, w: 90, d: 7, r: 3.5 },
              0,
              P,
            ),
          )
          .join(""),
        { tone: "faint" },
      ),
    ),
  );
  const caps = k.corners(BOARD, 11);
  o.push(
    mat(
      "brass",
      ...caps.map(([x, y]) => S(k.cylinder(x, y, 3.2, 0, 0.5, P, 24))),
      L(
        caps.map(([x, y]) => k.lineOnTop([x - 2.2, y - 0.9], [x + 2.2, y + 0.9], 0.5, P)).join(""),
        { tone: "mid", free: true },
      ),
    ),
  );
  return o.join("");
}

// ---------- paper: flat drawing laid on a sheet ----------
const flat = (plan, z, inner, id) =>
  `<g ${id ? `id="${id}"` : ""} transform="${k.topMatrix([plan.x, plan.y], z, P, "x")}">${inner}</g>`;
const sheet = (plan, z, h, n) =>
  mat(
    "sheet",
    ...Array.from({ length: n }, (_, i) =>
      S(k.slabOf({ ...plan, x: plan.x + i * 0.4, y: plan.y - i * 0.3 }, z + i * h, h, P, 2), {
        tone: "lo",
      }),
    ),
  );
const txt = (x, y, s, size, extra = "") =>
  `<text x="${f(x)}" y="${f(y)}" font-size="${size}" ${extra}>${s}</text>`;
const rule = (x, y, w) => `M${f(x)} ${f(y)}h${f(w)}`;

function paper() {
  const lines = [
    [0, 88],
    [5, 78],
    [10, 84],
    [15, 52],
  ].map(([dy, w]) => rule(10, 28 + dy, w * 0.62));
  const inner = `<g class="ink">${txt(10, 13, "Question 1", 7.5, 'class="b"')}${txt(108, 13, "60 minutes", 5, 'text-anchor="end"')}<path d="M10 17.500H108" stroke-width=".8"/>
    <path class="q" d="${lines.join("")}${[54, 59, 64, 69].map((y, i) => rule(16, y, [84, 78, 88, 60][i])).join("")}"/>${["(a)", "(b)"].map((s, i) => txt(9.5, 55.5 + i * 10, s, 4)).join("")}
    <g transform="translate(84 24)"><path d="M0 0v24M0 2h14M14 2L19 17" stroke-width=".7"/><path d="M-5 24h12" stroke-width="1.4"/><circle cx="19.500" cy="18.500" r="2.200" fill="#1d1d1b"/></g></g>`;
  const clip = { x: PAPER.x + 6, y: PAPER.y + 4 };
  return (
    shadow(PAPER) +
    sheet(PAPER, 0, 0.8, 3) +
    flat({ x: PAPER.x + 0.8, y: PAPER.y - 0.6 }, 2.4, inner) +
    mat(
      "steel",
      L(k.lineOnTop([clip.x, clip.y + 5], [clip.x + 8, clip.y], 2.5, P), {
        tone: "mid",
        free: true,
        className: "staple",
      }),
    )
  );
}

// ---------- the script: two facing pages ----------
const PW = SCRIPT.w / 2;
const marks = []; // what is written, in the order it is written
const write = (m0, m1, from, to, svg, kind = "ink") => {
  marks.push({ m0, m1, from, to });
  return `<g class="w ${kind}" data-w="${marks.length - 1}">${svg}</g>`;
};
function script() {
  const o = [
    shadow(SCRIPT, 0, 0.1, 5),
    sheet({ ...SCRIPT, w: PW - 0.5 }, 0, 0.9, 4),
    sheet({ ...SCRIPT, x: SCRIPT.x + PW + 0.5, w: PW - 0.5 }, 0, 0.9, 4),
  ];
  const Z = 3.6,
    A = { x: SCRIPT.x + 1.2, y: SCRIPT.y - 0.9 },
    B = { x: SCRIPT.x + PW + 1.7, y: SCRIPT.y - 0.9 };
  // left page: diagram, then the table
  let a = `<path class="rule" d="${Array.from({ length: 14 }, (_, i) => rule(0, 16 + i * 8.6, PW - 1)).join("")}M13 0V139"/>`;
  a += write(
    5.4,
    9.6,
    [34, 14],
    [64, 48],
    `<path pathLength="1" class="draw" d="M34 14V46M26 46H46M34 17H58M58 17L66 42"/><circle class="pop" cx="66.800" cy="44.500" r="2.800"/>`,
  );
  a += write(
    9.0,
    9.9,
    [76, 24],
    [84, 40],
    `<g class="pop">${txt(48, 13.5, "cork", 5)}${txt(66, 29, "l", 6, 'font-style="italic"')}${txt(72, 47, "bob", 5)}</g>`,
  );
  const X = [18, 44, 70, 96, 121],
    Y0 = 60,
    RH = 10.6;
  a += write(
    14.0,
    15.0,
    [18, 60],
    [121, 60],
    `<path pathLength="1" class="draw" d="M18 ${Y0}H121M18 ${Y0 + RH}H121M18 ${f(Y0 + RH * 7)}H121M18 ${Y0}V${f(Y0 + RH * 7)}M44 ${Y0}V${f(Y0 + RH * 7)}M70 ${Y0}V${f(Y0 + RH * 7)}M96 ${Y0}V${f(Y0 + RH * 7)}M121 ${Y0}V${f(Y0 + RH * 7)}"/>${["l / m", "t / s", "T / s", "T² / s²"].map((h, i) => txt((X[i] + X[i + 1]) / 2, Y0 + 7.4, h, 5, 'class="b" text-anchor="middle"')).join("")}`,
  );
  DATA.rows.forEach((r, i) => {
    const y = Y0 + RH * (i + 1) + 7.5,
      c = (j, s) => txt((X[j] + X[j + 1]) / 2, y, s, 5.6, 'text-anchor="middle"');
    const m = 15.4 + i * 2.4; // Measuring: 15 minutes, from 15 to 30
    a += write(m, m + 1.4, [22, y - 2], [66, y - 2], c(0, r.l) + c(1, r.t));
  });
  DATA.rows.forEach((r, i) => {
    const y = Y0 + RH * (i + 1) + 7.5,
      c = (j, s) => txt((X[j] + X[j + 1]) / 2, y, s, 5.6, 'text-anchor="middle"');
    const m = 30.2 + i * 0.75; // Tabulation: 30 to 35
    a += write(m, m + 0.6, [74, y - 2], [116, y - 2], c(2, r.T) + c(3, r.T2));
  });
  // right page: graph, part (b), working
  const gx = 18,
    gy = 8,
    gw = 100,
    gh = 66;
  const X2 = (l) => gx + ((l - DATA.x0) / (DATA.x1 - DATA.x0)) * gw,
    Y2 = (v) => gy + gh - ((v - DATA.y0) / (DATA.y1 - DATA.y0)) * gh;
  let grid = "",
    heavy = "";
  for (let i = 0; i <= 50; i++)
    i % 5 ? (grid += `M${f(gx + i * 2)} ${gy}v${gh}`) : (heavy += `M${f(gx + i * 2)} ${gy}v${gh}`);
  for (let i = 0; i <= 33; i++)
    i % 5
      ? (grid += `M${gx} ${f(gy + gh - i * 2)}h${gw}`)
      : (heavy += `M${gx} ${f(gy + gh - i * 2)}h${gw}`);
  let b = `<path class="g1" d="${grid}"/><path class="g2" d="${heavy}"/>`;
  b += write(
    35.3,
    36.6,
    [gx, gy],
    [gx + gw, gy + gh],
    `<path pathLength="1" class="draw" d="M${gx} ${gy}V${gy + gh}H${gx + gw}"/><g class="pop">${txt(gx + gw, gy + gh + 6, "l / m", 4.8, 'text-anchor="end"')}${txt(gx - 2, gy - 1.6, "T² / s²", 4.8)}</g>`,
  );
  DATA.rows.forEach((r, i) => {
    const x = X2(+r.l),
      y = Y2(+r.T2),
      m = 37 + i * 0.9;
    b += write(
      m,
      m + 0.5,
      [x - 1.6, y - 1.6],
      [x + 1.6, y + 1.6],
      `<path pathLength="1" class="draw" d="M${f(x - 1.7)} ${f(y - 1.7)}l3.400 3.400M${f(x + 1.7)} ${f(y - 1.7)}l-3.400 3.400"/>`,
    );
  });
  const La = DATA.x0 + 0.03,
    Lb = DATA.x1 - 0.03,
    fit = (l) => DATA.slope * l + DATA.intercept;
  b += write(
    42.8,
    44.2,
    [X2(La), Y2(fit(La))],
    [X2(Lb), Y2(fit(Lb))],
    `<path pathLength="1" class="draw line" d="M${f(X2(La))} ${f(Y2(fit(La)))}L${f(X2(Lb))} ${f(Y2(fit(Lb)))}"/>`,
  );
  b += `<g class="ink">${txt(6, 91, "(b)", 5.4, 'class="b"')}</g>`;
  [
    [92, 90],
    [84, 97],
    [58, 104],
  ].forEach(([w, y], i) => {
    b += write(
      45.6 + i * 3,
      48 + i * 3,
      [18, y],
      [18 + w, y],
      `<path class="hand" d="${wave(18, y, w, i)}"/>`,
    );
  });
  b += write(
    55.3,
    56.8,
    [18, 115],
    [78, 115],
    txt(18, 117, `slope = ${DATA.slope.toFixed(2)} s² m⁻¹`, 6),
  );
  b += write(
    57.2,
    58.8,
    [18, 126],
    [80, 126],
    txt(18, 128, `g = 4π² ÷ slope = ${DATA.g.toFixed(2)} m s⁻²`, 6, 'class="b"'),
  );
  // the examiner's pen, once the hour is up
  const tick = (x, y) => `<path pathLength="1" class="draw" d="M${x} ${y}l2.600 3.400 5-8.400"/>`;
  a += write(60.05, 60.25, [0, 0], [0, 0], tick(80, 34) + tick(4, 78) + tick(4, 110), "red");
  b += write(60.25, 60.45, [0, 0], [0, 0], tick(5, 40) + tick(84, 104) + tick(113, 126), "red");
  o.push(flat(A, Z, a), flat(B, Z, b));
  o.push(
    mat(
      "steel",
      `<path class="iso-line" data-tone="mid" data-free="true" style="stroke-width:1.2" d="${k.lineOnTop([SCRIPT.x + PW + 0.4, SCRIPT.y + 30], [SCRIPT.x + PW + 0.4, SCRIPT.y + 38], Z, P)}${k.lineOnTop([SCRIPT.x + PW + 0.4, SCRIPT.y + 102], [SCRIPT.x + PW + 0.4, SCRIPT.y + 110], Z, P)}"/>`,
    ),
  );
  return { svg: o.join(""), A, B, Z };
}
// A line of handwriting: joined loops, never a straight bar.
function wave(x, y, w, seed) {
  let d = `M${x} ${y}`,
    u = x,
    i = seed * 7;
  while (u < x + w - 3) {
    const s = 1.5 + ((i * 37) % 10) / 9,
      h = 1.5 + ((i * 53) % 10) / 6;
    if (i % 6 === 5) {
      u += 2.2;
      d += `M${f(u)} ${y}`;
    } else {
      d += `q${f(s / 2)} ${f(-h * 2)} ${f(s)} 0`;
      u += s;
    }
    i++;
  }
  return d;
}

// ---------- the clock ----------
function clock() {
  const [cx, cy] = CLOCK,
    o = [];
  const base = { x: cx - 34, y: cy - 15, w: 68, d: 30, r: 4 };
  o.push(shadow({ ...base, x: base.x - 3, w: base.w + 8, d: base.d + 6 }, 0, 0.1, 5));
  o.push(
    mat(
      "box-wood",
      S(k.slabOf(base, 0, 5, P, 6, 0.8)),
      S(k.slabOf(k.insetPlan(base, 5), 5, 5, P, 6, 0.8)),
      L(k.sideSeam(base, 2.5, P, 6), { tone: "faint" }),
    ),
  );
  const F = G.frameOf([cx, cy, CZ], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  // two brass legs from the plinth to the case, the case, then its bezel
  o.push(
    mat(
      "brass",
      ...[-17, 17].map((dx) =>
        S(k.cylinder(cx + dx, cy, 3.4, 10, CZ - Math.sqrt(CR * CR - dx * dx) - 9.5, P, 24)),
      ),
      ...[-17, 17].map((dx) => S(k.cylinder(cx + dx, cy, 5, 10, 1.8, P, 24))),
    ),
  );
  o.push(
    mat(
      "brass",
      S(k.cylinder(cx, cy, 2.6, CZ + CR - 0.5, 7, P, 20)),
      S(k.cylinder(cx, cy, 6.2, CZ + CR + 6.5, 4, P, 32, 0.5)),
      L(k.knurl(cx, cy, 6.2, CZ + CR + 6.5, CZ + CR + 10.5, 34, P), { tone: "lo" }),
    ),
  );
  o.push(
    mat(
      "brass",
      S(G.disc(-CT / 2, CT / 2 - 3, CR, F, P)),
      L([-4.5, 1.5].map((s) => G.arcOf(F, s, CR, P)).join(""), { tone: "lo" }),
      S(G.ringBand(CT / 2 - 3, CT / 2, CR - 4.5, CR + 1.6, F, P)),
    ),
  );
  const M = k.sideMatrix([cx, FACE_Y - 1.2], CZ, P, "left"),
    R = CR - 4.5;
  const pt = (m, r) => {
    const t = (m / 60) * 2 * Math.PI;
    return [f(Math.sin(t) * r), f(-Math.cos(t) * r)];
  };
  const wedge = (m0, m1, r) => {
    const [x0, y0] = pt(m0, r),
      [x1, y1] = pt(m1, r);
    return `M0 0L${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}Z`;
  };
  let m = 0,
    secs = "";
  DATA.parts.forEach((p, i) => {
    secs += `<path class="sec" data-sec="${i}" d="${wedge(m, m + p.minutes, R - 9)}"/>`;
    m += p.minutes;
  });
  const ticks = [1, 5].map((step) =>
    Array.from({ length: 60 / step }, (_, i) => i * step)
      .filter((i) => step === 5 || i % 5)
      .map((i) => {
        const [a, b] = pt(i, R - 0.9),
          [c, d] = pt(i, R - (step === 5 ? 4.4 : 2.8));
        return `M${a} ${b}L${c} ${d}`;
      })
      .join(""),
  );
  const nums = [60, 15, 30, 45]
    .map((n) => {
      const [x, y] = pt(n, R - 13.5);
      return txt(x, y + 2.2, n, 6.2, 'text-anchor="middle" class="b"');
    })
    .join("");
  o.push(
    `<g class="dial" transform="${M}"><circle r="${R}" fill="#fbfaf5"/>${secs}<path class="t1" d="${ticks[0]}"/><path class="t2" d="${ticks[1]}"/>${nums}<g data-desk="hand"><path d="M0 7V-${R - 6}" /><circle r="2.900"/></g><path class="glint" d="M-26 -18A32 32 0 0 1 -6 -31"/></g>`,
  );
  return o.join("");
}

// ---------- bell, calculator, ruler, rubber, pencil ----------
function bell() {
  const [x, y] = [134, -98],
    o = [shadow({ x: x - 24, y: y - 24, w: 52, d: 52, r: 26 })];
  const F = G.frameOf([x, y, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  o.push(
    mat(
      "black-iron",
      S(k.cylinder(x, y, 23, 0, 4, P, 56, 0.6)),
      L(k.sideArc(x, y, 23, 1.6, P, 40), { tone: "faint" }),
    ),
  );
  o.push(mat("chrome", S(k.cylinder(x, y, 5, 4, 3, P, 24))));
  const dome = Array.from({ length: 13 }, (_, i) => {
    const t = ((i / 12) * Math.PI) / 2;
    return [7 + 15.5 * Math.sin(t), Math.max(0.01, 20 * Math.cos(t)), 1];
  });
  o.push(
    `<g data-desk="dome">` +
      mat(
        "chrome",
        S(G.solidOf([[6, 20], ...dome], F, P)),
        L(G.arcOf(F, 8.4, 19.9, P), { tone: "lo" }),
      ) +
      `</g>`,
  );
  o.push(
    `<g data-desk="plunger">` +
      mat(
        "brass",
        S(k.cylinder(x, y, 2.6, 22, 5, P, 20)),
        S(k.cylinder(x, y, 4.6, 27, 2.6, P, 28, 0.4)),
      ) +
      `</g>`,
  );
  return o.join("");
}
function calculator() {
  const C = { x: 126, y: -28, w: 56, d: 98, r: 5 },
    o = [shadow(C)];
  o.push(
    mat(
      "black-plastic",
      S(k.slabOf(C, 0, 7, P, 6, 0.8)),
      L(k.sideSeam(C, 3, P, 6), { tone: "faint" }),
    ),
  );
  const win = { x: C.x + 6, y: C.y + 8, w: 44, d: 17, r: 1.2 };
  o.push(mat("lcd", S(k.slabOf(win, 7, 0.4, P, 3))));
  o.push(
    `<g transform="${k.topMatrix([win.x, win.y], 7.4, P, "x")}"><text data-desk="calc" x="41" y="12.200" font-size="10.500" text-anchor="end" fill="#1c2417">0</text></g>`,
  );
  const keys = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) keys.push([c, r]);
  const key = ([c, r]) =>
    S(
      k.slabOf(
        { x: C.x + 6 + c * 9.1, y: C.y + 32 + r * 10.2, w: 7.2, d: 7, r: 1.4 },
        7,
        r < 2 ? 1.4 : 2,
        P,
        3,
        0.3,
      ),
    );
  o.push(
    mat("steel", ...keys.filter(([c, r]) => !(r > 2 && c > 2)).map(key)),
    mat("aluminium", ...keys.filter(([c, r]) => r > 2 && c > 2).map(key)),
  );
  return o.join("");
}
function rulerAndRubber() {
  const R = { x: -150, y: 113, w: 262, d: 17, r: 1 },
    o = [shadow(R)];
  const mm = k.topTicks(R.x + 6, R.x + 6 + 250, 2.5, 10, R.y, 2, [2.4, 4], P),
    half = k.topTicks(R.x + 18.5, R.x + 6 + 250, 25, 99, R.y, 2, [3.2, 3.2], P);
  o.push(
    mat(
      "rule",
      S(k.slabOf(R, 0, 2, P, 2)),
      L(mm.minor, { tone: "lo" }),
      L(half.minor + half.major, { tone: "lo" }),
      L(mm.major, { tone: "mid" }),
      ...Array.from({ length: 11 }, (_, i) =>
        k.faceTextSvg(k.topMatrix([R.x + 6 + i * 25, R.y + 12.4], 2, P, "x"), String(i), {
          size: 5,
          tone: "mid",
          anchor: "middle",
        }),
      ),
    ),
  );
  const E = { x: 140, y: 92, w: 26, d: 14, r: 2.4 };
  o.push(
    shadow(E, 0, 0.1, 3),
    mat("sheet", S(k.slabOf(E, 0, 7, P, 5, 0.5))),
    mat(
      "sleeve",
      S(
        k.slabOf(
          { x: E.x + 9, y: E.y - 0.3, w: E.w - 8.6, d: E.d + 0.6, r: 2.4 },
          -0.01,
          7.4,
          P,
          5,
        ),
      ),
    ),
  );
  return o.join("");
}
function pencil() {
  const F = G.frameAlong([0, 0, 0], G.unit3([0.62, 0.12, 0.78])),
    o = [];
  o.push(
    mat(
      "black-plastic",
      S(
        G.solidOf(
          [
            [0, 0.25],
            [4, 1],
          ],
          F,
          P,
        ),
      ),
    ),
  );
  o.push(
    mat(
      "box-wood",
      S(
        G.solidOf(
          [
            [4, 1],
            [14, 3.6],
          ],
          F,
          P,
        ),
      ),
    ),
  );
  o.push(
    mat(
      "red-plastic",
      S(G.disc(14, 84, 3.6, F, P)),
      L(G.ribsOf(F, 14, 84, 3.6, 6, P, { least: 0.1 }), { tone: "faint" }),
    ),
  );
  o.push(
    mat(
      "aluminium",
      S(G.disc(84, 92, 3.8, F, P)),
      L([86, 88, 90].map((s) => G.arcOf(F, s, 3.8, P)).join(""), { tone: "lo" }),
    ),
  );
  o.push(mat("felt", S(G.disc(92, 98, 3.4, F, P))));
  const dir = at([20, 8, 0]),
    o0 = at([0, 0, 0]);
  return `<g data-desk="pencil"><path class="iso-halo" style="filter:blur(2.500px);opacity:.3" d="M${o0}L${dir}l-2 5Z"/>${o.join("")}</g>`;
}

const s = script();
const body = [
  board(),
  paper(),
  clock(),
  bell(),
  s.svg,
  calculator(),
  rulerAndRubber(),
  pencil(),
].join("");
const svg = k.figureSvg({
  width: W,
  height: H,
  className: "xd-svg",
  label: "desk",
  body,
});
const base = at([0, 0, 0]);
const pages = [
  ["A", s.A],
  ["B", s.B],
].map(([, o]) => o);
const onPage = (i, [u, v]) => {
  const pg = pages[i],
    q = at([pg.x + u, pg.y + v, s.Z]);
  return [f(q[0] - base[0]), f(q[1] - base[1])];
};
let seenB = false;
const beats = marks
  .filter((m) => m.m0 < 60)
  .map((m, i) => {
    if (m.m0 > 35) seenB = true;
    const pg = seenB ? 1 : 0;
    return { m0: m.m0, m1: m.m1, a: onPage(pg, m.from), b: onPage(pg, m.to) };
  });
const readAt = [
  [14, 28],
  [70, 28],
  [14, 44],
  [80, 60],
].map(([u, v]) => {
  const q = at([PAPER.x + u, PAPER.y + v, 14]);
  return [f(q[0] - base[0]), f(q[1] - base[1])];
});
const rest = (() => {
  const q = at([100, 60, 12]);
  return [f(q[0] - base[0]), f(q[1] - base[1])];
})();
const live = { all: marks.map((m) => [m.m0, m.m1]), beats, readAt, rest };
const calc = {
  periods: rows.map((r) => r.T),
  slope: DATA.slope.toFixed(2),
  g: DATA.g.toFixed(2),
};
mkdirSync(dirname(OUT), { recursive: true });
const ts = `// Generated by packages/apparatus/figures/exam-desk/build.mjs. Do not edit by hand.
// The exam desk's drawing, and when and where each thing on the script is written (minutes into
// the hour, and the pencil's path in the drawing's units).
export const EXAM_DESK_SVG = ${JSON.stringify(compactSvg(svg).replace(/role="img" aria-label="desk"/, 'aria-hidden="true"'))};

export const EXAM_DESK_LIVE: {
  /** Each mark on the script: from when to when it is written. */
  readonly all: readonly (readonly [number, number])[];
  /** The pencil's strokes, in order: when, and from where to where. */
  readonly beats: readonly {
    readonly m0: number;
    readonly m1: number;
    readonly a: readonly [number, number];
    readonly b: readonly [number, number];
  }[];
  /** Where the pencil's point follows the question, and where it is put down. */
  readonly readAt: readonly (readonly [number, number])[];
  readonly rest: readonly [number, number];
  /** What the calculator shows: each period, the slope and g. */
  readonly calc: { readonly periods: readonly string[]; readonly slope: string; readonly g: string };
} = ${JSON.stringify({ ...live, calc })};
`;
writeFileSync(OUT, ts);
console.log(
  "wrote",
  OUT,
  `${(ts.length / 1024).toFixed(0)} KB`,
  (svg.match(/class="iso-solid/g) ?? []).length,
  "solids",
);
