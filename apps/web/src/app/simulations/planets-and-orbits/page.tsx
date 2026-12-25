import "@pa/i18n/simulations";
import "@pa/i18n/simulations/planets-and-orbits";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/planets-and-orbits.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { PlanetsAndOrbits } from "./sim";

export const metadata: Metadata = simulationMetadata("planets-and-orbits");

/** A planet and its star (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function PlanetsAndOrbitsPage() {
  return (
    <>
      <SimulationData id="planets-and-orbits" />
      <PlanetsAndOrbits />
    </>
  );
}
