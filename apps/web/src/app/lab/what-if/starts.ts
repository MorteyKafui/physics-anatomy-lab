// Open on the bench (FixExperiment board; docs/content/ai-tutor-brief.md): the events a what-if
// run opens with in every practical other than the pendulum: its scenario, then the bench built
// the right way, so it starts at Measure. Only the What if sheet loads this, when it opens, so no
// lab carries another practical's shelf.
import type { Json, NewEvent } from "@pa/engine";
import { CORRECT_LEADS, methodOfMixtures } from "@pa/experiments";
import {
  practicalScenarioEvent,
  throughCheck,
  type Scenario,
} from "@pa/experiments/what-if-scenario";

import { LENS_APPARATUS, SHELF_EVENT as LENS_SHELF_EVENT } from "../lens/shelf-state";
import { MIXTURES_APPARATUS, SHELF_EVENT as MIXTURES_SHELF_EVENT } from "../mixtures/shelf-state";
import { OHMS_LAW_APPARATUS } from "../ohms-law/shelf-state";

const event = (kind: string, data: Json): NewEvent => ({ kind, data });

/** Every part taken from the shelf, then setting up begun. */
const shelf = (kind: string, parts: readonly string[]): NewEvent[] => [
  ...parts.map((pick) => ({ kind, data: { pick } })),
  { kind, data: { done: true } },
];

const BUILT: Record<string, (s: Scenario) => NewEvent[]> = {
  "ohms-law": () => [
    ...shelf("ohms-law.shelf", OHMS_LAW_APPARATUS),
    ...CORRECT_LEADS.map(([from, to]) => event("lead.connect", { from, to })),
  ],
  "converging-lens": () => [
    ...shelf(LENS_SHELF_EVENT.screen, LENS_APPARATUS.screen),
    event("gauze.height", { to: 0 }),
  ],
  "converging-lens-pins": () => [
    ...shelf(LENS_SHELF_EVENT.pins, LENS_APPARATUS.pins),
    event("pin.tip", { pin: "object", to: 0 }),
    event("pin.tip", { pin: "search", to: 0 }),
  ],
  "method-of-mixtures": (s) => [
    ...shelf(MIXTURES_SHELF_EVENT.water, MIXTURES_APPARATUS.water),
    event("cylinder.fill", { vessel: "cold", to: s.V!, angle: 0 }),
    event("cylinder.fill", { vessel: "hot", to: methodOfMixtures.hot.volume, angle: 0 }),
    event("lid.set", { on: true }),
  ],
  "method-of-mixtures-solid": (s) => [
    ...shelf(MIXTURES_SHELF_EVENT.solid, MIXTURES_APPARATUS.solid),
    event("balance.weigh", { what: "solid" }),
    event("balance.weigh", { what: "empty" }),
    event("calorimeter.fill", { to: s.water! }),
    event("balance.weigh", { what: "filled" }),
    event("lid.set", { on: true }),
  ],
};

/** The first events of a practical's what-if run, or undefined where it cannot open on a bench. */
export function practicalWhatIfStart(experiment: string, set: Scenario): NewEvent[] | undefined {
  const built = BUILT[experiment];
  return built && [practicalScenarioEvent(experiment, set), ...throughCheck(built(set))];
}
