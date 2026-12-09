/**
 * The Simulations page's cards (design/mockups/Simulations.dc.html): which simulations exist,
 * which are live, and the one reading each card shows, computed from the model (AGENTS.md rule
 * 1) with the set-up its figure opens on.
 */
import { helmholtz, resonanceLength } from "@pa/physics";

import { SIMULATIONS, simulationHref, type SimulationEntry } from "../_landing/simulations";
import { INITIAL, readingsOf } from "./vibrating-string/model";

export type SimulationId = SimulationEntry["id"];

/** The badge on each card: a quantity and its value, as the figure opens. */
export function badgeOf(id: SimulationId): string {
  switch (id) {
    case "vibrating-string":
      return `v = ${readingsOf(INITIAL).speed.toFixed(1)} m/s`;
    case "resonance-tube": {
      // The figure's tube: 1 m long, 2.0 cm inside radius, at 28 °C, with the 512 Hz fork.
      const l = resonanceLength({ length: 1, radius: 0.02, temperatureC: 28 }, 512, 1);
      return l === undefined ? "" : `L₁ = ${(l * 100).toFixed(1)} cm`;
    }
    case "helmholtz-resonator": {
      // The figure's flask: 150 cm³ of water at 28 °C.
      const f = helmholtz.resonantFrequency(helmholtz.ROUND_BOTTOM_FLASK, {
        waterVolume: 150e-6,
        temperatureC: 28,
      });
      return f === null ? "" : `f₀ = ${f.toFixed(0)} Hz`;
    }
  }
}

export interface Card extends SimulationEntry {
  readonly href: string | null;
  readonly badge: string;
  readonly picture: string;
}

/** Every card, in the page's order. Only a live simulation links anywhere. */
export const CARDS: readonly Card[] = SIMULATIONS.map((s) => ({
  ...s,
  href: s.live ? simulationHref(s.id) : null,
  badge: badgeOf(s.id),
  picture: `/simulations/${s.id}.svg`,
}));
