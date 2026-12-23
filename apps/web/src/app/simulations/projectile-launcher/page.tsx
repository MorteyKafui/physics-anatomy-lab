import { t } from "@pa/i18n";
import "@pa/i18n/simulations";
import "@pa/i18n/simulations/projectile-launcher";
import "@pa/apparatus/iso.css";
import "@pa/apparatus/projectile-launcher.css";
import type { Metadata } from "next";

import { absolute } from "../../site";
import { ProjectileLauncher } from "./sim";

export const metadata: Metadata = {
  title: `${t("pl.name")} · ${t("sim.back")} · Physics Anatomy`,
  description: t("pl.why"),
  alternates: { canonical: absolute("/simulations/projectile-launcher") },
};

/** The projectile launcher (Simulations, ADRs 0049 and 0065), on the shared simulation screen. */
export default function ProjectileLauncherPage() {
  return <ProjectileLauncher />;
}
