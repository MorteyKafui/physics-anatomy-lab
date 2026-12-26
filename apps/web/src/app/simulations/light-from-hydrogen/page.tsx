import "@pa/i18n/simulations";
import "@pa/i18n/simulations/light-from-hydrogen";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/light-from-hydrogen.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { LightFromHydrogen } from "./sim";

export const metadata: Metadata = simulationMetadata("light-from-hydrogen");

/** Light from hydrogen (Simulations, ADR 0049), on the shared simulation screen. */
export default function LightFromHydrogenPage() {
  return (
    <>
      <SimulationData id="light-from-hydrogen" />
      <LightFromHydrogen />
    </>
  );
}
