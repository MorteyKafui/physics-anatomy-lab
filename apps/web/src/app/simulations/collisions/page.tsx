import "@pa/i18n/simulations";
import "@pa/i18n/simulations/collisions";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/collisions.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { Collisions } from "./sim";

export const metadata: Metadata = simulationMetadata("collisions");

/** Collisions on an air track (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function CollisionsPage() {
  return (
    <>
      <SimulationData id="collisions" />
      <Collisions />
    </>
  );
}
