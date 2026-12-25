import "@pa/i18n/simulations";
import "@pa/i18n/simulations/vibrating-string";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/sonometer.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { VibratingString } from "./sim";

export const metadata: Metadata = simulationMetadata("vibrating-string");

/** The vibrating string on a sonometer (Simulations, ADR 0049), on the shared simulation screen. */
export default function VibratingStringPage() {
  return (
    <>
      <SimulationData id="vibrating-string" />
      <VibratingString />
    </>
  );
}
