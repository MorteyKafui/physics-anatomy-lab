import "@pa/i18n/simulations";
import "@pa/i18n/simulations/resonance-tube";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/resonance-tube.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { ResonanceTube } from "./sim";

export const metadata: Metadata = simulationMetadata("resonance-tube");

/** The resonance tube (Simulations, ADR 0049), on the shared simulation screen. */
export default function ResonanceTubePage() {
  return (
    <>
      <SimulationData id="resonance-tube" />
      <ResonanceTube />
    </>
  );
}
