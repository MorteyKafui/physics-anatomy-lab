import "@pa/i18n/simulations";
import "@pa/i18n/simulations/helmholtz-resonator";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/helmholtz.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { HelmholtzResonator } from "./sim";

export const metadata: Metadata = simulationMetadata("helmholtz-resonator");

/** The singing flask, a Helmholtz resonator (Simulations, ADR 0049), on the shared screen. */
export default function HelmholtzResonatorPage() {
  return (
    <>
      <SimulationData id="helmholtz-resonator" />
      <HelmholtzResonator />
    </>
  );
}
