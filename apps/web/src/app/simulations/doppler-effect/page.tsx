import "@pa/i18n/simulations";
import "@pa/i18n/simulations/doppler-effect";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/doppler-effect.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { DopplerEffect } from "./sim";

export const metadata: Metadata = simulationMetadata("doppler-effect");

/** A siren that goes past (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function DopplerEffectPage() {
  return (
    <>
      <SimulationData id="doppler-effect" />
      <DopplerEffect />
    </>
  );
}
