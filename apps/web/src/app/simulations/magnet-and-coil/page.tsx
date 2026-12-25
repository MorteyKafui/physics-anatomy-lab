import "@pa/i18n/simulations";
import "@pa/i18n/simulations/magnet-and-coil";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/magnet-and-coil.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { MagnetAndCoil } from "./sim";

export const metadata: Metadata = simulationMetadata("magnet-and-coil");

/** The magnet and coil (Simulations, ADR 0049), on the shared simulation screen. */
export default function MagnetAndCoilPage() {
  return (
    <>
      <SimulationData id="magnet-and-coil" />
      <MagnetAndCoil />
    </>
  );
}
