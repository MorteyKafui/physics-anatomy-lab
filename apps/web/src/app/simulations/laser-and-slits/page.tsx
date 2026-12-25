import "@pa/i18n/simulations";
import "@pa/i18n/simulations/laser-and-slits";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/laser-and-slits.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { LaserAndSlits } from "./sim";

export const metadata: Metadata = simulationMetadata("laser-and-slits");

/** The laser and slits (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function LaserAndSlitsPage() {
  return (
    <>
      <SimulationData id="laser-and-slits" />
      <LaserAndSlits />
    </>
  );
}
