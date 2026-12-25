import "@pa/i18n/simulations";
import "@pa/i18n/simulations/photoelectric-effect";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/photoelectric-effect.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { PhotoelectricEffect } from "./sim";

export const metadata: Metadata = simulationMetadata("photoelectric-effect");

/** The photoelectric effect (Simulations, ADR 0049), on the shared simulation screen. */
export default function PhotoelectricEffectPage() {
  return (
    <>
      <SimulationData id="photoelectric-effect" />
      <PhotoelectricEffect />
    </>
  );
}
