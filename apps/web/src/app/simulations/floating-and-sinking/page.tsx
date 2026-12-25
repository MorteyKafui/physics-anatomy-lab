import "@pa/i18n/simulations";
import "@pa/i18n/simulations/floating-and-sinking";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/floating-and-sinking.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { FloatingAndSinking } from "./sim";

export const metadata: Metadata = simulationMetadata("floating-and-sinking");

/** Floating and sinking (Simulations, ADR 0049), on the shared simulation screen. */
export default function FloatingAndSinkingPage() {
  return (
    <>
      <SimulationData id="floating-and-sinking" />
      <FloatingAndSinking />
    </>
  );
}
