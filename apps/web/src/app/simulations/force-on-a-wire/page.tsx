import "@pa/i18n/simulations";
import "@pa/i18n/simulations/force-on-a-wire";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/force-on-a-wire.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { ForceOnAWire } from "./sim";

export const metadata: Metadata = simulationMetadata("force-on-a-wire");

/** The force on a wire (Simulations, ADR 0049), on the shared simulation screen. */
export default function ForceOnAWirePage() {
  return (
    <>
      <SimulationData id="force-on-a-wire" />
      <ForceOnAWire />
    </>
  );
}
