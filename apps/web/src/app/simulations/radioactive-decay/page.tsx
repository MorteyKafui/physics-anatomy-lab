import "@pa/i18n/simulations";
import "@pa/i18n/simulations/radioactive-decay";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/radioactive-decay.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { RadioactiveDecay } from "./sim";

export const metadata: Metadata = simulationMetadata("radioactive-decay");

/** Radioactive decay (Simulations, ADR 0049), on the shared simulation screen. */
export default function RadioactiveDecayPage() {
  return (
    <>
      <SimulationData id="radioactive-decay" />
      <RadioactiveDecay />
    </>
  );
}
