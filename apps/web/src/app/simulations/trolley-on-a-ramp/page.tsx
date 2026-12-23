import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/trolley-on-a-ramp";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/trolley-on-a-ramp.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { TrolleyOnARamp } from "./sim";

export const metadata: Metadata = {
  title: `${t("tr.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("tr.why"),
  alternates: { canonical: absolute("/simulations/trolley-on-a-ramp") },
};

/** A trolley on a ramp (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function TrolleyOnARampPage() {
  return <TrolleyOnARamp />;
}
