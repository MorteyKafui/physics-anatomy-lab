import { t } from "@pa/i18n";
import "@pa/i18n/converging-lens";
import type { Metadata } from "next";

import { FixScreen } from "../../fix/screen";

/** Fix the experiment (FixExperiment board): practice, offline, not marked. */
export const metadata: Metadata = {
  title: `${t("lab.help.fix")} · ${t("experiments.converging-lens-pins.title")} · Physics Anatomy`,
};

export default function FixPage() {
  return (
    <FixScreen
      experiment="converging-lens-pins"
      practical={t("experiments.converging-lens-pins.title")}
    />
  );
}
