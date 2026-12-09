// The Simulations page's card pictures: each figure's light page, opened in Chromium with reduced
// motion so its live layer draws its still frame, saved as one standalone SVG with the styles it
// uses. Run from the repository root after the figures are built with --light:
//   node packages/apparatus/scripts/card-svg.mjs
// Writes apps/web/public/simulations/<id>.svg. The numbers in the drawing are the model's, as on
// the figure's own page.
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..", "..");
const require = createRequire(join(ROOT, "e2e", "package.json"));
const { chromium } = require("@playwright/test");

const FIGURES = [
  { id: "vibrating-string", page: "sonometer/sonometer-light.html" },
  { id: "resonance-tube", page: "resonance-tube/resonance-tube-light.html" },
  { id: "helmholtz-resonator", page: "helmholtz/helmholtz-light.html" },
];
const OUT = join(ROOT, "apps", "web", "public", "simulations");
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ reducedMotion: "reduce", colorScheme: "light" });
for (const { id, page: file } of FIGURES) {
  const page = await context.newPage();
  await page.goto(pathToFileURL(join(HERE, "..", "figures", file)).href);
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
        if (/\.(iso|sn-|rt-|hz-)|--anatomy/.test(text) && !/^@font-face|^body|^html/.test(text))
          rules.push(text);
      }
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = rules.join("\n");
    clone.insertBefore(style, clone.firstChild);
    return new XMLSerializer().serializeToString(clone);
  });
  writeFileSync(join(OUT, `${id}.svg`), `${svg}\n`);
  console.log("wrote", `${id}.svg`, `${(svg.length / 1024).toFixed(0)} KB`);
  await page.close();
}
await browser.close();
