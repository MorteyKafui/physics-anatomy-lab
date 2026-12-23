// The Simulations page's card pictures: each figure's light page, opened in Chromium with reduced
// motion so its live layer draws its still frame, saved as one standalone SVG with the styles it
// uses. Run from the repository root after the figures are built with --light:
//   bun packages/apparatus/scripts/card-svg.mjs [--only=vibrating-string]
// Writes apps/web/public/simulations/<id>.svg and <id>.webp. The numbers in the drawing are the model's, as on
// the figure's own page. Figures whose parts carry real materials (data-material, the sonometer)
// are captured in real colour (packages/ui materials.css), as the site draws them. The sonometer's
// still for the landing page (<id>.png, turned into .webp) is captured from its dark page.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");
const require = createRequire(join(ROOT, "e2e", "package.json"));
const { chromium } = require("@playwright/test");

/** The figures not named after their simulation; every other one is figures/<id>. */
const FIGURE = { "vibrating-string": "sonometer", "helmholtz-resonator": "helmholtz" };
const { SIMULATIONS } = await import("../../../apps/web/src/app/_landing/simulations.ts");
const FIGURES = SIMULATIONS.map(({ id }) => {
  const figure = FIGURE[id] ?? id;
  return { id, page: `${figure}/${figure}-light.html` };
});
const OUT = join(ROOT, "apps", "web", "public", "simulations");
/** `--only=<id>` captures one figure (its pages must be built); otherwise every one. */
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const wanted = ({ id }) => !only || id === only;
mkdirSync(OUT, { recursive: true });

const MATERIALS = readFileSync(join(ROOT, "packages", "ui", "src", "materials.css"), "utf8");
/** The landing page's stills: a PNG of the dark page's figure at this width, made a WebP after. */
const STILLS = [{ id: "vibrating-string", page: "sonometer/sonometer.html", width: 1448 }];

const browser = await chromium.launch();
const context = await browser.newContext({ reducedMotion: "reduce", colorScheme: "light" });
for (const { id, page: file } of FIGURES.filter(wanted)) {
  const page = await context.newPage();
  await page.goto(pathToFileURL(join(HERE, "..", "figures", file)).href);
  await page.addStyleTag({ content: MATERIALS });
  await page.waitForTimeout(800);
  const svg = await page.evaluate(() => {
    const figure = document.querySelector("svg.iso-svg");
    if (!figure) throw new Error("no figure");
    const clone = figure.cloneNode(true);
    const box = figure.viewBox.baseVal;
    clone.setAttribute("width", String(box.width));
    clone.setAttribute("height", String(box.height));
    clone.setAttribute("class", `${clone.getAttribute("class") ?? ""} iso`);
    clone.setAttribute("data-theme", "light");
    clone.removeAttribute("tabindex");
    // Each figure's colours are custom properties set on its card or page; carry the resolved
    // values on the drawing itself, so it looks the same on its own.
    const computed = getComputedStyle(figure);
    const vars = [];
    for (let i = 0; i < computed.length; i++) {
      const name = computed[i];
      if (name.startsWith("--")) vars.push(`${name}:${computed.getPropertyValue(name).trim()}`);
    }
    clone.setAttribute("style", vars.join(";"));
    const rules = [];
    for (const sheet of document.styleSheets)
      for (const rule of sheet.cssRules) {
        // The tokens are set on .iso; here the drawing itself carries that class.
        const text = rule.cssText.replace(/body\.iso|\.iso\[data-theme="light"\]/g, ".iso");
        if (
          /\.(iso|sn-|rt-|hz-|ls-|ms-|pl-|or-|le-|lp-|gs-|pa-figure)|--anatomy/.test(text) &&
          !/^@font-face|^body|^html/.test(text)
        )
          rules.push(text);
      }
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = rules.join("\n");
    clone.insertBefore(style, clone.firstChild);
    return new XMLSerializer().serializeToString(clone);
  });
  writeFileSync(join(OUT, `${id}.svg`), `${svg}\n`);
  console.log("wrote", `${id}.svg`, `${(svg.length / 1024).toFixed(0)} KB`);
  // The same picture as a small WebP. The sonometer's is its landing still instead (STILLS).
  if (!STILLS.some((s) => s.id === id)) {
    const webp = await page.evaluate(async (text) => {
      const image = new Image();
      image.src = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1448;
      canvas.height = Math.round((1448 * image.height) / image.width);
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/webp", 0.8).split(",")[1];
    }, svg);
    writeFileSync(join(OUT, `${id}.webp`), Buffer.from(webp, "base64"));
    console.log("wrote", `${id}.webp`);
  }
  await page.close();
}
for (const { id, page: file, width } of STILLS.filter(wanted)) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(pathToFileURL(join(HERE, "..", "figures", file)).href);
  await page.addStyleTag({ content: MATERIALS });
  const figure = page.locator("svg.iso-svg").first();
  const box = await figure.boundingBox();
  await page.setViewportSize({ width: 1600, height: 1000 });
  await figure.evaluate((el, w) => el.setAttribute("style", `width:${w}px;height:auto`), width);
  await page.waitForTimeout(800);
  // Only the drawing: no page, card or plate behind it (the landing lays it on its own ground).
  await page.addStyleTag({
    content:
      "html,body,body *:not(svg):not(svg *){background:transparent!important;box-shadow:none!important;border-color:transparent!important}",
  });
  await figure.screenshot({ path: join(OUT, `${id}.png`), omitBackground: true });
  console.log("wrote", `${id}.png`, box ? "" : "(no box)");
  await page.close();
}
await browser.close();
