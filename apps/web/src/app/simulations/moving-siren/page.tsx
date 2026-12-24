import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/moving-siren";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/moving-siren.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { MovingSiren } from "./sim";

export const metadata: Metadata = {
  title: `${t("dp.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("dp.why"),
  alternates: { canonical: absolute("/simulations/moving-siren") },
};

/** A siren that goes past (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function MovingSirenPage() {
  return <MovingSiren />;
}
