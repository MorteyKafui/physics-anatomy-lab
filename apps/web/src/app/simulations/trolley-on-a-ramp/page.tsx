import "@pa/i18n/simulations";
import "@pa/i18n/simulations/trolley-on-a-ramp";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/trolley-on-a-ramp.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { TrolleyOnARamp } from "./sim";

export const metadata: Metadata = simulationMetadata("trolley-on-a-ramp");

/** A trolley on a ramp (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function TrolleyOnARampPage() {
  return (
    <>
      <SimulationData id="trolley-on-a-ramp" />
      <TrolleyOnARamp />
    </>
  );
}
