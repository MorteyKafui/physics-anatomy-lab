import "@pa/i18n/simulations";
import "@pa/i18n/simulations/electric-field";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/electric-field.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { ElectricField } from "./sim";

export const metadata: Metadata = simulationMetadata("electric-field");

/** The electric field (Simulations, ADR 0049), on the shared simulation screen. */
export default function ElectricFieldPage() {
  return (
    <>
      <SimulationData id="electric-field" />
      <ElectricField />
    </>
  );
}
