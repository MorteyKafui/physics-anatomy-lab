import "@pa/i18n/simulations";
import "@pa/i18n/simulations/gas-syringe";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/gas-syringe.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { GasSyringe } from "./sim";

export const metadata: Metadata = simulationMetadata("gas-syringe");

/** Air in a syringe (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function GasSyringePage() {
  return (
    <>
      <SimulationData id="gas-syringe" />
      <GasSyringe />
    </>
  );
}
