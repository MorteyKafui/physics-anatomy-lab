import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/helmholtz-resonator";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/helmholtz.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { HelmholtzResonator } from "./sim";

export const metadata: Metadata = {
  title: `${t("hz.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("hz.why"),
  alternates: { canonical: absolute("/simulations/helmholtz-resonator") },
};

/** The singing flask, a Helmholtz resonator (Simulations, ADR 0049), on the shared screen. */
export default function HelmholtzResonatorPage() {
  return <HelmholtzResonator />;
}
