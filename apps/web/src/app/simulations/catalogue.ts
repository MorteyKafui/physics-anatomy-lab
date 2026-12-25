/**
 * The Simulations page's cards (design/mockups/redesign/simulations.html): every simulation that is
 * built, topic by topic, from A to Z.
 */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/simulations";

import { SIMULATIONS, simulationHref, type SimulationEntry } from "../_landing/simulations";
import { inOrder } from "../_topics/order";

export interface Card extends SimulationEntry {
  readonly href: string;
  readonly picture: string;
}

export const CARDS: readonly Card[] = inOrder(
  SIMULATIONS.filter((s) => s.live),
  (s) => t(`sim.name.${s.id}` as MessageKey),
).map((s) => ({
  ...s,
  href: simulationHref(s.id),
  picture: `/simulations/${s.id}-card.webp`,
}));
