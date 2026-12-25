import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ripple-tank";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/ripple-tank.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { RippleTank } from "./sim";

export const metadata: Metadata = simulationMetadata("ripple-tank");

/** The ripple tank (Simulations, ADR 0049), on the shared simulation screen. */
export default function RippleTankPage() {
  return (
    <>
      <SimulationData id="ripple-tank" />
      <RippleTank />
    </>
  );
}
