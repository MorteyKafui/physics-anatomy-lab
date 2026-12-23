import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/glass-and-prism";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/glass-and-prism.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { GlassAndPrism } from "./sim";

export const metadata: Metadata = {
  title: `${t("gp.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("gp.why"),
  alternates: { canonical: absolute("/simulations/glass-and-prism") },
};

/** Glass block and prism (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function GlassAndPrismPage() {
  return <GlassAndPrism />;
}
