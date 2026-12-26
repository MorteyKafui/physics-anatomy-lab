import type { Topic } from "@pa/ui";

/**
 * The simulations the site names (ADR 0049; design/mockups/LandingSimulations.dc.html). This is the
 * one list: the menus, the Simulations page, the shelf, the offline packs and the tests all read it.
 * What a new simulation needs besides its line here: docs/how-to/add-a-simulation.md.
 * Its order here is not what a visitor sees: every list is from A to Z (app/_topics/order.ts).
 * `live` is true only once a simulation's page is built; until then it shows "Coming next" and
 * links nowhere (AGENTS.md rule 2).
 */
const LIST = [
  { id: "vibrating-string", topic: "waves", live: true },
  { id: "resonance-tube", topic: "waves", live: true },
  { id: "helmholtz-resonator", topic: "waves", live: true },
  { id: "doppler-effect", topic: "waves", live: true },
  { id: "ripple-tank", topic: "waves", live: true },
  { id: "laser-and-slits", topic: "light", live: true },
  { id: "lenses", topic: "light", live: true },
  { id: "glass-and-prism", topic: "light", live: true },
  { id: "capacitor", topic: "electricity", live: true },
  { id: "circuit-bench", topic: "electricity", live: true },
  { id: "electric-field", topic: "electricity", live: true },
  { id: "force-on-a-wire", topic: "electricity", live: true },
  { id: "magnet-and-coil", topic: "electricity", live: true },
  { id: "ac-circuit", topic: "electricity", live: true },
  { id: "floating-and-sinking", topic: "mechanics", live: true },
  { id: "ice-to-steam", topic: "heat", live: true },
  { id: "photoelectric-effect", topic: "modern", live: true },
  { id: "radioactive-decay", topic: "modern", live: true },
  { id: "electron-beam", topic: "modern", live: true },
  { id: "light-from-hydrogen", topic: "modern", live: true },
  { id: "lamps", topic: "electricity", live: true },
  { id: "gas-syringe", topic: "heat", live: true },
  { id: "mass-on-a-spring", topic: "mechanics", live: true },
  { id: "projectile-launcher", topic: "mechanics", live: true },
  { id: "trolley-on-a-ramp", topic: "mechanics", live: true },
  { id: "collisions", topic: "mechanics", live: true },
  { id: "metre-rule", topic: "mechanics", live: true },
  { id: "planets-and-orbits", topic: "mechanics", live: true },
] as const satisfies readonly { id: string; topic: Topic; live: boolean }[];

export interface SimulationEntry {
  id: (typeof LIST)[number]["id"];
  topic: Topic;
  live: boolean;
}
export const SIMULATIONS: readonly SimulationEntry[] = LIST;

/** The Simulations page. */
export const SIMULATIONS_HREF = "/simulations";

export const simulationHref = (id: SimulationEntry["id"]) => `${SIMULATIONS_HREF}/${id}`;
