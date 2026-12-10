import type { Topic } from "@pa/ui";

/**
 * The simulations the site names (ADR 0049; design/mockups/LandingSimulations.dc.html): the
 * header's topic menus, the footer and the landing page's Simulations section read this list.
 * `live` is true only once a simulation's page is built; until then it shows "Coming next" and
 * links nowhere (AGENTS.md rule 2).
 */
export interface SimulationEntry {
  id: "vibrating-string" | "resonance-tube" | "helmholtz-resonator";
  topic: Topic;
  live: boolean;
}

export const SIMULATIONS: readonly SimulationEntry[] = [
  { id: "vibrating-string", topic: "waves", live: true },
  { id: "resonance-tube", topic: "waves", live: false },
  { id: "helmholtz-resonator", topic: "waves", live: false },
];

/** The Simulations page. */
export const SIMULATIONS_HREF = "/simulations";

export const simulationHref = (id: SimulationEntry["id"]) => `${SIMULATIONS_HREF}/${id}`;
