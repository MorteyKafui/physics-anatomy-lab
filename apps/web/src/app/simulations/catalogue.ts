/**
 * The Simulations page's cards (design/mockups/Simulations.dc.html): which simulations exist and
 * which are live.
 */
import { SIMULATIONS, simulationHref, type SimulationEntry } from "../_landing/simulations";

export interface Card extends SimulationEntry {
  readonly href: string | null;
  readonly picture: string;
}

/** Every card, in the page's order. Only a live simulation links anywhere. */
export const CARDS: readonly Card[] = SIMULATIONS.map((s) => ({
  ...s,
  href: s.live ? simulationHref(s.id) : null,
  picture: `/simulations/${s.id}.svg`,
}));
