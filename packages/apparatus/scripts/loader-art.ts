/**
 * Writes the site's loader (LessonDetails board, approved by Mortey on 18 December 2026), cut from
 * the lab's own pendulum, into packages/ui/src:
 *
 *   loader-still.svg   the clamp's jaw and the split cork, only the shapes inside the loader's view,
 *                      in the colours the lab's stylesheets give them. One file that loader.css
 *                      points to, so no page or script carries it (the offline pack's budget)
 *   loader-art.ts      the thread and the bob, drawn in the page
 *   loader.css         the swing: 8°, under the 10° the coach warns about, for a 0.200 m thread
 *
 * Run it again after the pendulum's art or its materials change:
 *
 *   bun packages/apparatus/scripts/loader-art.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

import { PENDULUM_ART } from "../src/pendulum-art";

const VIEW = { x: 392, y: 96, width: 76, height: 214 };
const LENGTH = 0.2;
const SWING = (8 * Math.PI) / 180;
const PIVOT = PENDULUM_ART.anchors.pivot!;
const R = PENDULUM_ART.bobRadius;
const ALONG = PENDULUM_ART.perMetre.y;
const UP = PENDULUM_ART.perMetre.z;

/** The top-level elements of an item's markup. */
function elements(svg: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < svg.length) {
    if (svg.startsWith("<g", i)) {
      let depth = 0;
      let j = i;
      const re = /<g[\s>]|<\/g>/g;
      for (;;) {
        re.lastIndex = j;
        const m = re.exec(svg)!;
        depth += m[0] === "</g>" ? -1 : 1;
        j = m.index + m[0].length;
        if (depth === 0) break;
      }
      out.push(svg.slice(i, j));
      i = j;
    } else {
      const j = svg.indexOf("/>", i) + 2;
      out.push(svg.slice(i, j));
      i = j;
    }
  }
  return out;
}

/** Whether any point of an element's paths lies inside the view, with a margin. */
function inView(el: string): boolean {
  for (const d of el.matchAll(/ d="([^"]+)"/g)) {
    const n = d[1]!.match(/-?\d+(\.\d+)?/g)!.map(Number);
    for (let k = 0; k + 1 < n.length; k += 2) {
      const [x, y] = [n[k]!, n[k + 1]!];
      if (
        x > VIEW.x - 4 &&
        x < VIEW.x + VIEW.width + 4 &&
        y > VIEW.y - 4 &&
        y < VIEW.y + VIEW.height + 4
      )
        return true;
    }
  }
  return false;
}

/**
 * A path without the points nobody can see at the loader's size: a corner's points closer together
 * than this many drawing units (a third of a pixel) become one.
 */
const NEAR = 0.7;
const slim = (svg: string) =>
  svg.replace(/ d="([^"]+)"/g, (_, d: string) => {
    let last: [number, number] | undefined;
    const kept = d.replace(/([ML])(-?[\d.]+)[ ,](-?[\d.]+)/g, (point, move, x, y) => {
      const at: [number, number] = [Number(x), Number(y)];
      if (move === "L" && last && Math.hypot(at[0] - last[0], at[1] - last[1]) < NEAR) return "";
      last = at;
      return point;
    });
    return ` d="${kept}"`;
  });

const parts = PENDULUM_ART.items
  .filter((it) => it.part === "clamp" || it.part === "cork")
  .map((it) => {
    const kept = slim(elements(it.svg).filter(inView).join(""));
    return kept ? (it.part === "clamp" ? `<g data-material="aluminium">${kept}</g>` : kept) : "";
  })
  .join("");

const bobAt = (a: number) => {
  const s = LENGTH * Math.sin(a);
  const c = LENGTH * Math.cos(a);
  return [PIVOT[0] - s * ALONG[0] - c * UP[0], PIVOT[1] - s * ALONG[1] - c * UP[1]] as const;
};
const topAt = (a: number) => [bobAt(a)[0], bobAt(a)[1] - R] as const;
const b0 = bobAt(0);
const t0 = topAt(0);
const v0 = [t0[0] - PIVOT[0], t0[1] - PIVOT[1]] as const;
const thread: string[] = [];
const bob: string[] = [];
for (let i = 0; i <= 8; i++) {
  const a = -SWING * Math.cos((Math.PI * i) / 8);
  const b = bobAt(a);
  const t = topAt(a);
  const v = [t[0] - PIVOT[0], t[1] - PIVOT[1]] as const;
  const turn = ((Math.atan2(v[1], v[0]) - Math.atan2(v0[1], v0[0])) * 180) / Math.PI;
  const scale = Math.hypot(...v) / Math.hypot(...v0);
  const at = `${i * 12.5}%`;
  thread.push(`${at}{transform:rotate(${turn.toFixed(3)}deg) scale(${scale.toFixed(4)})}`);
  bob.push(
    `${at}{transform:translate(${(b[0] - b0[0]).toFixed(2)}px,${(b[1] - b0[1]).toFixed(2)}px)}`,
  );
}
const f = (n: number) => +n.toFixed(2);
const bobSvg =
  `<circle cx="${f(b0[0])}" cy="${f(b0[1])}" r="${R}" class="pa-bob-body"/>` +
  `<circle cx="${f(b0[0] - R * 0.32)}" cy="${f(b0[1] - R * 0.36)}" r="${f(R * 0.38)}" class="pa-bob-light"/>` +
  `<circle cx="${f(b0[0])}" cy="${f(b0[1])}" r="${R}" class="pa-bob-edge"/>`;
const threadSvg = `<path class="pa-thread" d="M${PIVOT[0]},${PIVOT[1]}L${f(t0[0])},${f(t0[1])}"/>`;

const UI = join(import.meta.dir, "../../ui/src");
const APPARATUS = join(import.meta.dir, "..");

/** The still parts with each shape's colours as the lab's dark theme computes them. */
async function painted(markup: string): Promise<string> {
  const require = createRequire(join(import.meta.dir, "../../../e2e/package.json"));
  const { chromium } = require("@playwright/test") as typeof import("@playwright/test");
  const sheets = [
    `${APPARATUS}/kit/iso.css`,
    `${UI}/tokens.css`,
    `${UI}/themes.css`,
    `${APPARATUS}/src/figure.css`,
    `${UI}/materials.css`,
  ]
    .map((file) => readFileSync(file, "utf8").replace(/@import[^;]+;/g, ""))
    .join("\n");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(
      `<html data-theme="lab"><style>${sheets}</style><svg class="iso iso-svg pa-figure" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}">${markup}</svg></html>`,
    );
    return await page.evaluate(() => {
      const names = new Map<string, string>();
      const hex = (c: string) => {
        const n = c.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
        return n
          ? `#${n
              .slice(1)
              .map((v) => Number(v).toString(16).padStart(2, "0"))
              .join("")}`
          : c;
      };
      const shapes = [...document.querySelectorAll("svg path")].flatMap((el) => {
        const c = getComputedStyle(el);
        const drawn = c.stroke !== "none" && parseFloat(c.strokeWidth) > 0;
        if (c.display === "none" || (c.fill === "none" && !drawn)) return [];
        // Every group's opacity over the shape, and its own.
        let opacity = 1;
        for (let e: Element | null = el; e && e.localName !== "svg"; e = e.parentElement)
          opacity *= Number(getComputedStyle(e).opacity);
        const rule = [
          `fill:${hex(c.fill)}`,
          ...(c.fillOpacity !== "1" ? [`fill-opacity:${c.fillOpacity}`] : []),
          ...(drawn
            ? [
                `stroke:${hex(c.stroke)}`,
                `stroke-width:${c.strokeWidth}`,
                `stroke-linejoin:${c.strokeLinejoin}`,
                ...(c.strokeOpacity !== "1" ? [`stroke-opacity:${c.strokeOpacity}`] : []),
              ]
            : []),
          ...(opacity !== 1 ? [`opacity:${Number(opacity.toFixed(3))}`] : []),
        ].join(";");
        if (!names.has(rule)) names.set(rule, `c${names.size}`);
        return [`<path class="${names.get(rule)}" d="${el.getAttribute("d")}"/>`];
      });
      const rules = [...names].map(([rule, name]) => `.${name}{${rule}}`).join("");
      return `<style>path{vector-effect:non-scaling-stroke}${rules}</style>${shapes.join("")}`;
    });
  } finally {
    await browser.close();
  }
}

const still = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}">${await painted(parts)}</svg>\n`;

const out = `// Generated by packages/apparatus/scripts/loader-art.ts from the lab's pendulum (PENDULUM_ART).
// Do not edit: run the script again.

/** The loader's view of the pendulum, in the pendulum's drawing units. */
export const LOADER_VIEWBOX = "${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}";
/** The thread, from the pivot in the cork to the top of the bob at rest. */
export const LOADER_THREAD = ${JSON.stringify(threadSvg)};
/** The brass bob at rest. */
export const LOADER_BOB = ${JSON.stringify(bobSvg)};
`;
// The swing, in CSS so it runs before the page's script: 8° either side, the thread turning and
// stretching about the pivot while the bob moves along its arc. Reduced motion hangs it still.
const css = `/* Generated by packages/apparatus/scripts/loader-art.ts. Do not edit: run the script again. */
/* The clamp's jaw and the split cork, which do not move: one shared file, kept offline. */
.pa-loader-still {
  background: url("./loader-still.svg") center / 100% 100% no-repeat;
}
.pa-loader-thread {
  transform-origin: ${PIVOT[0]}px ${PIVOT[1]}px;
  animation: pa-loader-thread 0.8s linear infinite alternate;
}
.pa-loader-bob {
  animation: pa-loader-bob 0.8s linear infinite alternate;
}
@keyframes pa-loader-thread {
${thread.map((k) => `  ${k}`).join("\n")}
}
@keyframes pa-loader-bob {
${bob.map((k) => `  ${k}`).join("\n")}
}
@media (prefers-reduced-motion: reduce) {
  .pa-loader-thread,
  .pa-loader-bob {
    animation: none !important;
  }
}
`;
writeFileSync(join(UI, "loader-still.svg"), still);
writeFileSync(join(UI, "loader-art.ts"), out);
writeFileSync(join(UI, "loader.css"), css);
console.log(`loader-still.svg ${still.length} bytes, loader-art.ts ${out.length} bytes`);
