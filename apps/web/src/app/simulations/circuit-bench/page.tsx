import "@pa/i18n/simulations";
import "@pa/i18n/simulations/circuit-bench";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/circuit-bench.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { CircuitBenchScreen } from "./sim";

export const metadata: Metadata = simulationMetadata("circuit-bench");

/** The circuit bench (Simulations, ADRs 0049 and 0074), on the shared simulation screen. */
export default function CircuitBenchPage() {
  return (
    <>
      <SimulationData id="circuit-bench" />
      <CircuitBenchScreen />
    </>
  );
}
