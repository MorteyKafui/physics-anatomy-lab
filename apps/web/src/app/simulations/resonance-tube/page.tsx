import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/resonance-tube";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/resonance-tube.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { ResonanceTube } from "./sim";

export const metadata: Metadata = {
  title: `${t("rt.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("rt.why"),
  alternates: { canonical: absolute("/simulations/resonance-tube") },
};

/** The resonance tube (Simulations, ADR 0049), on the shared simulation screen. */
export default function ResonanceTubePage() {
  return <ResonanceTube />;
}
