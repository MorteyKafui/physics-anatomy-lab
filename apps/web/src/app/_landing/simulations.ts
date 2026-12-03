import {
  resonanceLength,
  resonantLength,
  sonometer,
  sonometerWireById,
  wireLinearDensity,
  type ResonanceTube,
} from "@pa/physics";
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

/**
 * The set-ups the landing page shows, the same as each simulation's Anatomy figure starts with
 * (the build.mjs of each figure in packages/apparatus/figures): a 30 SWG steel wire under 2.5 kg, its pulley losing
 * 0.5 % of the load; a 1 m tube of 2.0 cm inside radius in air at 28 °C under a 512 Hz fork.
 * These are the inputs; every number the page prints comes out of @pa/physics.
 */
export const SONOMETER_SETUP = {
  wire: "steel-30",
  /** Hanger 0.5 kg and four 0.5 kg slotted masses. */
  load: 2.5,
  pulleyLoss: 0.005,
  /**
   * The lengths the movable bridge can make, in metres: the live figure's own reach
   * (SONOMETER_SETUP in @pa/apparatus/sonometer, which a test holds this to). Kept here so the
   * header and cards need not load the figure's drawing.
   */
  reach: [0.1, 0.88] as const,
} as const;

export const RESONANCE_TUBE_SETUP: { tube: ResonanceTube; fork: number } = {
  tube: { length: 1, radius: 0.02, temperatureC: 28 },
  fork: 512,
};

export const SONOMETER_MU = wireLinearDensity(sonometerWireById(SONOMETER_SETUP.wire)!);

/** The landing sonometer's readout at a vibrating length, in metres: v and f₁. */
export function sonometerAt(length: number) {
  return sonometer({
    mu: SONOMETER_MU,
    load: SONOMETER_SETUP.load,
    pulleyLoss: SONOMETER_SETUP.pulleyLoss,
    length,
  });
}

/**
 * Where the landing sonometer's bridge starts: the first resonance with the 256 Hz fork that the
 * figure stands beside, to the nearest millimetre the scale reads.
 */
export const SONOMETER_START = (() => {
  const v = sonometerAt(1)!.speed;
  return Math.round(resonantLength(256, v, 1)! * 1000) / 1000;
})();

/** Where the air in the tube first booms for the set-up's fork, in metres below the mouth. */
export const firstTubeResonance = () =>
  resonanceLength(RESONANCE_TUBE_SETUP.tube, RESONANCE_TUBE_SETUP.fork, 1);
