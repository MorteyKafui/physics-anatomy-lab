import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/doppler-effect";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/doppler-effect.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { DopplerEffect } from "./sim";

export const metadata: Metadata = {
  title: `${t("dp.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("dp.why"),
  alternates: { canonical: absolute("/simulations/doppler-effect") },
};

/** A siren that goes past (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function DopplerEffectPage() {
  return <DopplerEffect />;
}
