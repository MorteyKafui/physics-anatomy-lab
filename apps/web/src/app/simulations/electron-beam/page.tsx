import "@pa/i18n/simulations";
import "@pa/i18n/simulations/electron-beam";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/electron-beam.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { ElectronBeam } from "./sim";

export const metadata: Metadata = simulationMetadata("electron-beam");

/** The electron beam (Simulations, ADR 0049), on the shared simulation screen. */
export default function ElectronBeamPage() {
  return (
    <>
      <SimulationData id="electron-beam" />
      <ElectronBeam />
    </>
  );
}
