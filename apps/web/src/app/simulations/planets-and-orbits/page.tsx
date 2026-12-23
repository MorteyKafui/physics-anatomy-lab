import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/planets-and-orbits";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/planets-and-orbits.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { PlanetsAndOrbits } from "./sim";

export const metadata: Metadata = {
  title: `${t("or.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("or.why"),
  alternates: { canonical: absolute("/simulations/planets-and-orbits") },
};

/** A planet and its star (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function PlanetsAndOrbitsPage() {
  return <PlanetsAndOrbits />;
}
