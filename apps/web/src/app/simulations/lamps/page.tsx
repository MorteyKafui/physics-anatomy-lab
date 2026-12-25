import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lamps";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/lamps.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { Lamps } from "./sim";

export const metadata: Metadata = simulationMetadata("lamps");

/** Lamps in series and parallel (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function LampsPage() {
  return (
    <>
      <SimulationData id="lamps" />
      <Lamps />
    </>
  );
}
