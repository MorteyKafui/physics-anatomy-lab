import "@pa/i18n/simulations";
import "@pa/i18n/simulations/mass-on-a-spring";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/mass-on-a-spring.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { MassOnASpring } from "./sim";

export const metadata: Metadata = simulationMetadata("mass-on-a-spring");

/** A load on a spring (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function MassOnASpringPage() {
  return (
    <>
      <SimulationData id="mass-on-a-spring" />
      <MassOnASpring />
    </>
  );
}
