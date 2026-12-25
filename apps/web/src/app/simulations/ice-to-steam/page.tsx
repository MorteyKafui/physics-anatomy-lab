import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ice-to-steam";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/ice-to-steam.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { IceToSteam } from "./sim";

export const metadata: Metadata = simulationMetadata("ice-to-steam");

/** Ice to steam (Simulations, ADR 0049), on the shared simulation screen. */
export default function IceToSteamPage() {
  return (
    <>
      <SimulationData id="ice-to-steam" />
      <IceToSteam />
    </>
  );
}
