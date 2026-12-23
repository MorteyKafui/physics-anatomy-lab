import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lamps";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/lamps.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { Lamps } from "./sim";

export const metadata: Metadata = {
  title: `${t("lp.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("lp.why"),
  alternates: { canonical: absolute("/simulations/lamps") },
};

/** Lamps in series and parallel (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function LampsPage() {
  return <Lamps />;
}
