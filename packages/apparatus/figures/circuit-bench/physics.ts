/**
 * The circuit bench board's physics, bundled for its page from the lab's own models: no number on
 * the board is typed in.
 *
 *   bun packages/apparatus/figures/circuit-bench/physics.ts
 */
import { rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const HERE = import.meta.dir;
const ENTRY = join(HERE, "physics.generated.ts");
writeFileSync(
  ENTRY,
  `import { solveNetwork } from "../../../physics/src/network";
import { lampAt, visibleLight } from "../../../physics/src/lamp";
import { glowColour, seen } from "../../src/lamps/glow";
Object.assign(globalThis, { PHYS: { solveNetwork, lampAt, visibleLight }, LOOK: { glowColour, seen } });
`,
);
const built = await Bun.build({
  entrypoints: [ENTRY],
  target: "browser",
  format: "iife",
  minify: true,
}).finally(() => rmSync(ENTRY));
if (!built.success) throw new Error(built.logs.join("\n"));
writeFileSync(
  join(HERE, "../../../../design/mockups/redesign/circuit-bench-physics.js"),
  `// packages/physics (network, lamp), bundled by packages/apparatus/figures/circuit-bench/physics.ts.\n${await built.outputs[0]!.text()}`,
);
