/**
 * The Simulations page's cards (design/mockups/redesign/simulations.html): every simulation that is
 * built, in the order they are listed.
 */
import { SIMULATIONS, simulationHref, type SimulationEntry } from "../_landing/simulations";

export interface Card extends SimulationEntry {
  readonly href: string;
  readonly picture: string;
}

export const CARDS: readonly Card[] = SIMULATIONS.filter((s) => s.live).map((s) => ({
  ...s,
  href: simulationHref(s.id),
  picture: `/simulations/${s.id}-card.webp`,
}));
