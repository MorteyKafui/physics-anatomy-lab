import "@pa/i18n/simulations";
import "@pa/i18n/simulations/glass-and-prism";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/glass-and-prism.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { GlassAndPrism } from "./sim";

export const metadata: Metadata = simulationMetadata("glass-and-prism");

/** Glass block and prism (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function GlassAndPrismPage() {
  return (
    <>
      <SimulationData id="glass-and-prism" />
      <GlassAndPrism />
    </>
  );
}
