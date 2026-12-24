import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/collisions";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/collisions.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { Collisions } from "./sim";

export const metadata: Metadata = {
  title: `${t("co.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("co.why"),
  alternates: { canonical: absolute("/simulations/collisions") },
};

/** Collisions on an air track (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function CollisionsPage() {
  return <Collisions />;
}
