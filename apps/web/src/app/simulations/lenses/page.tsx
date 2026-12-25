import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lenses";
import "@pa/apparatus/figure.css";
import "@pa/apparatus/lenses.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { Lenses } from "./sim";

export const metadata: Metadata = simulationMetadata("lenses");

/** The lenses (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function LensesPage() {
  return (
    <>
      <SimulationData id="lenses" />
      <Lenses />
    </>
  );
}
