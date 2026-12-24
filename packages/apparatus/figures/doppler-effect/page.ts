/**
 * The live figure on a page of its own, doppler-effect-light.html, which scripts/card-pictures.mjs
 * turns into the simulation's card picture. It is the app's own component part of the way past the
 * microphone, so the waves on the card are where the model says they are.
 *
 *   bun packages/apparatus/figures/doppler-effect/page.ts
 */
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const HERE = import.meta.dir;
const ENTRY = join(HERE, "page.generated.ts");
writeFileSync(
  ENTRY,
  `import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { figure } from "../../scripts/loaders/doppler-effect";
const [Figure, props] = figure;
createRoot(document.querySelector("#at")).render(createElement(Figure, props));
`,
);
const built = await Bun.build({
  entrypoints: [ENTRY],
  target: "browser",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
}).finally(() => rmSync(ENTRY));
if (!built.success) throw new Error(built.logs.join("\n"));
const css = [
  "../../../ui/src/tokens.css",
  "../../kit/iso.css",
  "../../src/figure.css",
  "../../src/doppler-effect/doppler-effect.css",
]
  .map((f) => readFileSync(join(HERE, f), "utf8").replace(/@import[^;]+;/g, ""))
  .join("\n");
const script = (await built.outputs[0]!.text()).replaceAll("</script", "<\\/script");
writeFileSync(
  join(HERE, "doppler-effect-light.html"),
  `<!doctype html><html lang="en-GB" data-theme="light"><meta charset="utf-8"><title>Moving siren</title>
<style>${css}</style><body class="iso" data-theme="light"><div id="at"></div><script type="module">${script}</script></body></html>
`,
);
