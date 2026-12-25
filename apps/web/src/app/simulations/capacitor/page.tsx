import "@pa/i18n/simulations";
import "@pa/i18n/simulations/capacitor";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/capacitor.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { Capacitor } from "./sim";

export const metadata: Metadata = simulationMetadata("capacitor");

/** The capacitor (Simulations, ADR 0049), on the shared simulation screen. */
export default function CapacitorPage() {
  return (
    <>
      <SimulationData id="capacitor" />
      <Capacitor />
    </>
  );
}
