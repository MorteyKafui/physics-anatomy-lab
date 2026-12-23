import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/laser-and-slits";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/laser-and-slits.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { LaserAndSlits } from "./sim";

export const metadata: Metadata = {
  title: `${t("ls.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("ls.why"),
  alternates: { canonical: absolute("/simulations/laser-and-slits") },
};

/** The laser and slits (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function LaserAndSlitsPage() {
  return <LaserAndSlits />;
}
