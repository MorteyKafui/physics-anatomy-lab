import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/mass-on-a-spring";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/mass-on-a-spring.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { MassOnASpring } from "./sim";

export const metadata: Metadata = {
  title: `${t("ms.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("ms.why"),
  alternates: { canonical: absolute("/simulations/mass-on-a-spring") },
};

/** A load on a spring (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function MassOnASpringPage() {
  return <MassOnASpring />;
}
