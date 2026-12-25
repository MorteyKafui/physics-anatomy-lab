import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ac-circuit";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/ac-circuit.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { AcCircuit } from "./sim";

export const metadata: Metadata = simulationMetadata("ac-circuit");

/** The A.C. circuit (Simulations, ADR 0049), on the shared simulation screen. */
export default function AcCircuitPage() {
  return (
    <>
      <SimulationData id="ac-circuit" />
      <AcCircuit />
    </>
  );
}
