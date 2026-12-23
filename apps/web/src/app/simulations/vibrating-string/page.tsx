import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/vibrating-string";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/sonometer.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { VibratingString } from "./sim";

export const metadata: Metadata = {
  title: `${t("vs.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("vs.why"),
  alternates: { canonical: absolute("/simulations/vibrating-string") },
};

/** The vibrating string on a sonometer (Simulations, ADR 0049), on the shared simulation screen. */
export default function VibratingStringPage() {
  return <VibratingString />;
}
