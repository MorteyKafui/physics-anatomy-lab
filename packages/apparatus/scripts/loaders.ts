/**
 * Draws the loaders of the experiments and simulations (docs/planning/redesign-plan.md; ADR 0056):
 * a close-up of each one's own apparatus doing its own job. The figure itself is photographed, in a
 * real browser and in the lab's materials, into packages/ui/src/loaders:
 *
 *   <id>-back.webp    what stands still, behind what moves
 *   <id>-move.webp    what moves: one picture that slides, or a strip of frames
 *   <id>-front.webp   what stands still in front of it, where anything does
 *
 * and packages/ui/src/loaders.css puts them together and moves them, so a loader needs no script:
 * it is on screen before the page's own code arrives. The pendulum's is drawn by loader-art.ts.
 *
 * Run it again after an apparatus or its materials change, or for a new experiment or simulation
 * (add its figure to loader-figures.tsx and its view here):
 *
 *   bun packages/apparatus/scripts/loaders.ts
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

type Slide = {
  /** The parts that move, by the figure's data-part names. */
  part: string;
  /** How far, in drawing units, there and back. */
  by: [number, number];
  seconds: number;
};
type Frames = {
  frames: number;
  /** The setting that changes from the first frame to the last. */
  sweep?: [prop: string, from: number, to: number];
  /** Or the frequency, Hz, of what is filmed over one whole swing, slowed a thousandfold. */
  hertz?: number;
  /** What sets it going. */
  start?: Record<string, unknown>;
  seconds: number;
  /** Plays there and back; otherwise round and round. */
  back: boolean;
};
type Loader = {
  id: string;
  view: [x: number, y: number, width: number];
  /** Pixels to a CSS pixel: 2 unless the pictures would be too heavy for a slow phone. */
  scale?: number;
} & (Slide | Frames);

/** Every picture is this shape, in CSS pixels at the size of a whole screen's loader, twice over. */
const W = 420;
const H = 300;
const LOADERS: Loader[] = [
  { id: "ohms-law", view: [270, 122, 270], part: "jockey", by: [120, -25], seconds: 1.8 },
  { id: "converging-lens", view: [366, -8, 250], part: "screen", by: [-60, 14.6], seconds: 1.8 },
  {
    id: "converging-lens-pins",
    view: [366, 4, 250],
    part: "pin-search",
    by: [-60, 14.6],
    seconds: 1.8,
  },
  { id: "method-of-mixtures", view: [182, 30, 250], part: "stirrer", by: [0, 13], seconds: 0.9 },
  {
    id: "method-of-mixtures-solid",
    view: [60, 14, 220],
    part: "block",
    by: [0, -46],
    seconds: 1.6,
  },
  {
    id: "vibrating-string",
    view: [168, 14, 236],
    scale: 1.25,
    frames: 12,
    // The wire's own note: half the length, and the speed of a wave on it.
    hertz: Math.sqrt((2.5 * 9.78) / 0.000605) / (2 * 0.39),
    start: { plucks: 1 },
    seconds: 0.9,
    back: false,
  },
  {
    id: "resonance-tube",
    view: [240, 20, 290],
    scale: 1.5,
    frames: 14,
    sweep: ["airColumn", 0.12, 0.22],
    seconds: 1.8,
    back: true,
  },
  {
    id: "helmholtz-resonator",
    view: [280, 140, 320],
    scale: 1,
    frames: 8,
    hertz: 178,
    seconds: 0.8,
    back: false,
  },
];

const HERE = import.meta.dir;
const APPARATUS = join(HERE, "..");
const UI = join(HERE, "../../ui/src");
const OUT = join(UI, "loaders");
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const built = await Bun.build({
  entrypoints: [join(HERE, "loader-figures.tsx")],
  target: "browser",
  define: { "process.env.NODE_ENV": '"production"' },
});
if (!built.success) throw new Error(built.logs.join("\n"));
// In a function of its own: a name such as `closed` would otherwise meet the page's window.closed.
const script = `(() => {${await built.outputs[0]!.text()}})();`;
const css = [
  `${APPARATUS}/kit/iso.css`,
  `${UI}/tokens.css`,
  `${UI}/themes.css`,
  `${APPARATUS}/src/figure.css`,
  `${UI}/materials.css`,
  `${APPARATUS}/src/sonometer/sonometer.css`,
  `${APPARATUS}/src/resonance-tube/resonance-tube.css`,
  `${APPARATUS}/src/helmholtz/helmholtz.css`,
]
  .map((file) => readFileSync(file, "utf8").replace(/@import[^;]+;/g, ""))
  .join("\n");

const require = createRequire(join(HERE, "../../../e2e/package.json"));
const { chromium } = require("@playwright/test") as typeof import("@playwright/test");
const browser = await chromium.launch();
const clip = { x: 0, y: 0, width: W, height: H };
const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
let total = 0;
let rules = "";

for (const l of LOADERS) {
  const page = await browser.newPage({
    viewport: { width: W, height: H },
    deviceScaleFactor: l.scale ?? 2,
  });
  page.on("pageerror", (e) => {
    throw e;
  });
  await page.clock.install({ time: 0 });
  await page.setContent(
    `<html data-theme="lab"><style>${css}
      html,body{margin:0;background:none!important}
      #at{position:absolute;inset:0;overflow:hidden}
      #at *{animation:none!important;transition:none!important}
      #at .iso-stage{position:absolute;inset:0;max-width:none!important;width:100%!important;height:100%!important;border:0!important;background:none!important}
      #at svg{position:absolute;inset:0;width:${W}px!important;height:${H}px!important;max-width:none!important;overflow:hidden!important}
    </style><div id="at" class="iso"></div></html>`,
  );
  await page.addScriptTag({ content: script });
  const [x, y, w] = l.view;
  await page.evaluate(
    ({ id, box }) => {
      const g = globalThis as unknown as Record<string, unknown> & {
        mountFigure: (id: string, el: HTMLElement) => unknown;
      };
      g.redraw = g.mountFigure(id, document.querySelector<HTMLElement>("#at")!);
      document.querySelector("#at svg")!.setAttribute("viewBox", box);
    },
    { id: l.id, box: `${x} ${y} ${w} ${(w * H) / W}` },
  );
  await page.clock.runFor(200);
  const shot = async () =>
    `data:image/png;base64,${(await page.screenshot({ clip, omitBackground: true })).toString("base64")}`;

  const pictures: Record<string, string> = {};
  let move: string;
  if ("part" in l) {
    // Each shape is behind the moving part, in it, or in front of it, by the painter's order.
    const layers = await page.evaluate((part) => {
      const parts = [...document.querySelectorAll(`#at svg [data-part="${part}"]`)];
      if (!parts.length) throw new Error(`no part ${part}`);
      const last = parts.at(-1)!;
      const shapes = [
        ...document.querySelectorAll<SVGElement>(
          "#at svg :is(path,circle,ellipse,line,rect,polygon,polyline,text,image,use)",
        ),
      ].filter((e) => !e.closest("defs,clipPath,mask,pattern"));
      const layer = (e: Element) =>
        parts.some((p) => p.contains(e))
          ? "move"
          : last.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING
            ? "front"
            : "back";
      for (const e of shapes) e.dataset.layer = layer(e);
      return [...new Set(shapes.map((e) => e.dataset.layer!))];
    }, l.part);
    for (const name of layers) {
      await page.addStyleTag({
        content: `#at svg [data-layer]{visibility:hidden!important} #at svg [data-layer="${name}"]{visibility:visible!important}`,
      });
      pictures[name] = await shot();
    }
    // As shares of the picture, so it moves right at every size.
    const dx = ((l.by[0] / w) * 100).toFixed(2);
    const dy = ((l.by[1] / ((w * H) / W)) * 100).toFixed(2);
    move = `animation: pa-loader-slide ${l.seconds / 2}s ease-in-out infinite alternate;\n  --pa-loader-by: ${dx}% ${dy}%;`;
  } else {
    if (l.start) {
      await page.evaluate(
        (p) => (globalThis as unknown as { redraw: (p: object) => void }).redraw(p),
        l.start,
      );
      await page.clock.runFor(400);
    }
    const shots: string[] = [];
    for (let i = 0; i < l.frames; i++) {
      if (l.sweep) {
        const [prop, from, to] = l.sweep;
        const k = (1 - Math.cos((Math.PI * i) / (l.frames - 1))) / 2;
        await page.evaluate(
          ({ prop, v }) =>
            (globalThis as unknown as { redraw: (p: object) => void }).redraw({ [prop]: v }),
          { prop, v: from + (to - from) * k },
        );
        await page.clock.runFor(100);
      } else if (i) await page.clock.runFor(1e6 / l.hertz! / l.frames);
      shots.push(await shot());
    }
    // What differs from frame to frame is cut out of the back and put, frame by frame, in a strip.
    const r = await page.evaluate(async (urls) => {
      const load = async (u: string) => {
        const img = new Image();
        img.src = u;
        await img.decode();
        const c = Object.assign(document.createElement("canvas"), {
          width: img.width,
          height: img.height,
        });
        const x = c.getContext("2d", { willReadFrequently: true })!;
        x.drawImage(img, 0, 0);
        return x.getImageData(0, 0, img.width, img.height);
      };
      const all = await Promise.all(urls.map(load));
      const { width: W, height: H } = all[0]!;
      const core = new Uint8Array(W * H);
      for (const f of all)
        for (let i = 0; i < W * H; i++)
          for (let k = 0; k < 4; k++)
            if (Math.abs(f.data[i * 4 + k]! - all[0]!.data[i * 4 + k]!) > 6) core[i] = 1;
      // A little wider in the strip than the hole in the back, so no seam shows at any size.
      const wide = new Uint8Array(W * H);
      const R = 3;
      let [x0, y0, x1, y1] = [W, H, 0, 0];
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++)
          if (core[y * W + x])
            for (let b = Math.max(0, y - R); b <= Math.min(H - 1, y + R); b++)
              for (let a = Math.max(0, x - R); a <= Math.min(W - 1, x + R); a++) {
                wide[b * W + a] = 1;
                x0 = Math.min(x0, a);
                y0 = Math.min(y0, b);
                x1 = Math.max(x1, a);
                y1 = Math.max(y1, b);
              }
      const canvas = (w: number, h: number) =>
        Object.assign(document.createElement("canvas"), { width: w, height: h });
      const back = canvas(W, H);
      const hole = new ImageData(new Uint8ClampedArray(all[0]!.data), W, H);
      for (let i = 0; i < W * H; i++) if (core[i]) hole.data[i * 4 + 3] = 0;
      back.getContext("2d")!.putImageData(hole, 0, 0);
      const w = x1 - x0 + 1;
      const h = y1 - y0 + 1;
      const strip = canvas(w, h * all.length);
      all.forEach((f, n) => {
        const cut = new ImageData(new Uint8ClampedArray(f.data), W, H);
        for (let i = 0; i < W * H; i++) if (!wide[i]) cut.data[i * 4 + 3] = 0;
        strip.getContext("2d")!.putImageData(cut, -x0, n * h - y0, x0, y0, w, h);
      });
      return {
        back: back.toDataURL(),
        strip: strip.toDataURL(),
        at: [x0 / W, y0 / H, w / W, h / H] as const,
      };
    }, shots);
    if (!(r.at[2] > 0)) throw new Error(`nothing moves in ${l.id}`);
    pictures.back = r.back;
    pictures.move = r.strip;
    const pct = (v: number) => `${(v * 100).toFixed(3)}%`;
    move = `inset: ${pct(r.at[1])} auto auto ${pct(r.at[0])};
  width: ${pct(r.at[2])};
  height: ${pct(r.at[3])};
  background-size: 100% ${l.frames * 100}%;
  animation: pa-loader-frames ${l.back ? l.seconds / 2 : l.seconds}s steps(${l.back ? l.frames - 1 : l.frames}, ${l.back ? "jump-none" : "end"}) infinite${l.back ? " alternate" : ""};
  --pa-loader-end: ${l.back ? "100%" : `${((l.frames / (l.frames - 1)) * 100).toFixed(4)}%`};`;
    if (l.back)
      move = move.replace(`steps(${l.frames - 1}, jump-none)`, `steps(${l.frames}, jump-none)`);
  }
  for (const [name, png] of Object.entries(pictures)) {
    const webp = await page.evaluate(
      async ([u, quality]) => {
        const img = new Image();
        img.src = u as string;
        await img.decode();
        const c = Object.assign(document.createElement("canvas"), {
          width: img.width,
          height: img.height,
        });
        c.getContext("2d")!.drawImage(img, 0, 0);
        return c.toDataURL("image/webp", quality as number).split(",")[1]!;
      },
      [png, name === "back" || ("frames" in l && name === "move") ? 0.6 : 0.8] as const,
    );
    const bytes = Buffer.from(webp, "base64");
    total += bytes.length;
    writeFileSync(join(OUT, `${l.id}-${name}.webp`), bytes);
    console.log(`${l.id}-${name}.webp ${kb(bytes.length)}`);
  }
  const at = `.pa-loader[data-loader="${l.id}"]`;
  const url = (n: string) => `background-image: url("./loaders/${l.id}-${n}.webp");`;
  rules += `
${at} > :nth-child(1) {
  ${pictures.back ? url("back") : ""}
}
${at} > :nth-child(2) {
  ${url("move")}
  ${move}
}
${pictures.front ? `${at} > :nth-child(3) {\n  ${url("front")}\n}\n` : ""}`;
  await page.close();
}
await browser.close();

writeFileSync(
  join(UI, "loaders.css"),
  `/* Generated by packages/apparatus/scripts/loaders.ts. Do not edit: run the script again. */
/* A loader: the apparatus in three layers, one shape at every size, fading out at its edge. */
.pa-loader {
  position: relative;
  display: inline-block;
  aspect-ratio: ${W} / ${H};
  overflow: hidden;
  mask-image: radial-gradient(closest-side, #000 74%, transparent);
}
.pa-loader > i {
  position: absolute;
  inset: 0;
  background: 0 0 / 100% 100% no-repeat;
}
@keyframes pa-loader-slide {
  to {
    translate: var(--pa-loader-by);
  }
}
@keyframes pa-loader-frames {
  to {
    background-position: 0 var(--pa-loader-end);
  }
}
${rules.trimStart()}
@media (prefers-reduced-motion: reduce) {
  .pa-loader > i {
    animation: none !important;
  }
}
`,
);
writeFileSync(
  join(UI, "loaders.ts"),
  `// Generated by packages/apparatus/scripts/loaders.ts. Do not edit: run the script again.

/** The experiments and simulations with a loader of their own, besides the pendulum. */
export const LOADERS: readonly string[] = ${JSON.stringify(
    LOADERS.map((l) => l.id),
    null,
    2,
  ).replace(/\n\]$/, ",\n]")};
`,
);
console.log(`total ${kb(total)}`);
