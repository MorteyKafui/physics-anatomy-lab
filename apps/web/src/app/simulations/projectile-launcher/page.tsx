import "@pa/i18n/simulations";
import "@pa/i18n/simulations/projectile-launcher";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/projectile-launcher.css";
import type { Metadata } from "next";

import { SimulationData, simulationMetadata } from "../seo";
import { ProjectileLauncher } from "./sim";

export const metadata: Metadata = simulationMetadata("projectile-launcher");

/** The projectile launcher (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function ProjectileLauncherPage() {
  return (
    <>
      <SimulationData id="projectile-launcher" />
      <ProjectileLauncher />
    </>
  );
}
