import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/lenses";
import "@pa/apparatus/figure.css";
import "@pa/apparatus/lenses.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { Lenses } from "./sim";

export const metadata: Metadata = {
  title: `${t("le.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("le.why"),
  alternates: { canonical: absolute("/simulations/lenses") },
};

/** The lenses (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function LensesPage() {
  return <Lenses />;
}
