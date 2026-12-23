import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/gas-syringe";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/gas-syringe.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { GasSyringe } from "./sim";

export const metadata: Metadata = {
  title: `${t("gs.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("gs.why"),
  alternates: { canonical: absolute("/simulations/gas-syringe") },
};

/** Air in a syringe (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function GasSyringePage() {
  return <GasSyringe />;
}
