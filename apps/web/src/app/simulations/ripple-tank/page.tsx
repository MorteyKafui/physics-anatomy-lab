import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/ripple-tank";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/ripple-tank.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { RippleTank } from "./sim";

export const metadata: Metadata = {
  title: `${t("rk.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("rk.why.meet"),
  alternates: { canonical: absolute("/simulations/ripple-tank") },
};

/** The ripple tank (Simulations, ADR 0049), on the shared simulation screen. */
export default function RippleTankPage() {
  return <RippleTank />;
}
