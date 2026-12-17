import { t } from "@pa/i18n";
import "@pa/i18n/method-of-mixtures";
import type { Metadata } from "next";

import { FixScreen } from "../../fix/screen";

/** Fix the experiment (FixExperiment board): practice, offline, not marked. */
export const metadata: Metadata = {
  title: `${t("lab.help.fix")} · ${t("experiments.method-of-mixtures.title")} · Physics Anatomy`,
};

export default function FixPage() {
  return (
    <FixScreen
      experiment="method-of-mixtures"
      practical={t("experiments.method-of-mixtures.title")}
    />
  );
}
