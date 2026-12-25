import "@pa/i18n/simulations";
import "@pa/i18n/simulations/metre-rule";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/metre-rule.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { MetreRule } from "./sim";

export const metadata: Metadata = simulationMetadata("metre-rule");

/** A metre rule on a knife edge (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function MetreRulePage() {
  return (
    <>
      <SimulationData id="metre-rule" />
      <MetreRule />
    </>
  );
}
